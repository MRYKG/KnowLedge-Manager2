import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000,
  withCredentials: true, // CRITICAL: Enable sending cookies for refresh token
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle auth errors and auto-refresh
api.interceptors.response.use(
  (response) => {
    // Check if backend provided a new access token (auto-refresh happened)
    const newAccessToken = response.headers['x-new-access-token'];
    if (newAccessToken) {
      console.log('Backend auto-refreshed token, updating client token');
      localStorage.setItem('token', newAccessToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
      // Dispatch custom event to notify AuthContext of token update
      window.dispatchEvent(new CustomEvent('tokenRefreshed', { detail: { token: newAccessToken } }));
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh token endpoint using API_BASE_URL
        const response = await axios.post(
          `${API_BASE_URL}/api/v1/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = response.data.data.accessToken;
        
        // Update token in localStorage
        localStorage.setItem('token', newAccessToken);
        
        // Update default header
        api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        
        // Dispatch custom event to notify AuthContext of token update
        window.dispatchEvent(new CustomEvent('tokenRefreshed', { detail: { token: newAccessToken } }));
        
        // Process queued requests
        processQueue(null, newAccessToken);
        
        // Retry original request
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, logout user
        processQueue(refreshError, null);
        localStorage.removeItem('token');
        
        // Dispatch logout event
        window.dispatchEvent(new CustomEvent('logoutRequired'));
        
        // Only redirect to login if not already there (prevents infinite loop)
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Export all API modules
export { authAPI } from './auth.js';
export { transcriptionAPI } from './transcription.js';
export { interviewAPI } from './interview.js';
export { tasksAPI } from './tasks.js';
export { grazittiAPI } from './grazitti.js';