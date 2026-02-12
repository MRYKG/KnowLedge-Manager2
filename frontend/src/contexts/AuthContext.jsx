import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/index.js';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      // Check URL for token first (from Google OAuth redirect)
      const urlParams = new URLSearchParams(window.location.search);
      const urlToken = urlParams.get('token');
      
      let token = localStorage.getItem('token');
      
      if (urlToken) {
        console.log('Token found in URL, saving to localStorage');
        token = urlToken;
        localStorage.setItem('token', urlToken);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      console.log('Checking auth status with token:', token ? 'exists' : 'none');
      
      if (token) {
        try {
          const response = await api.get('/api/v1/auth/me');
          if (response.data.success) {
            setUser({ token, ...response.data.data });
            console.log('User authenticated:', response.data.data.email);
          } else {
            console.log('Token validation failed, clearing token');
            localStorage.removeItem('token');
          }
        } catch (error) {
          console.error('Error validating token:', error.message);
          localStorage.removeItem('token');
        }
      } else {
        // No access token, try to refresh using cookie
        console.log('No access token found, attempting refresh...');
        try {
          const response = await api.post('/api/v1/auth/refresh');
          const newAccessToken = response.data.data.accessToken;
          localStorage.setItem('token', newAccessToken);
          
          // Get user info with new token
          const userResponse = await api.get('/api/v1/auth/me');
          if (userResponse.data.success) {
            setUser({ token: newAccessToken, ...userResponse.data.data });
            console.log('User authenticated via refresh:', userResponse.data.data.email);
          }
        } catch (error) {
          console.log('No valid refresh token, user needs to login');
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = (userData) => {
    console.log('Login called with:', userData); // Debug log
    setUser(userData);
    if (userData.token) {
      localStorage.setItem('token', userData.token);
      console.log('Token stored in localStorage:', userData.token); // Debug log
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/v1/auth/logout');
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('token');
    }
  };

  // Handle token refresh events from API interceptor
  useEffect(() => {
    const handleTokenRefreshed = (event) => {
      const { token } = event.detail;
      console.log('Token refreshed, updating localStorage and user state');
      localStorage.setItem('token', token);
      if (user) {
        setUser({ ...user, token });
      }
    };

    const handleLogoutRequired = () => {
      console.log('Logout required, clearing auth state');
      setUser(null);
      localStorage.removeItem('token');
    };

    window.addEventListener('tokenRefreshed', handleTokenRefreshed);
    window.addEventListener('logoutRequired', handleLogoutRequired);

    return () => {
      window.removeEventListener('tokenRefreshed', handleTokenRefreshed);
      window.removeEventListener('logoutRequired', handleLogoutRequired);
    };
  }, [user]);

  const value = {
    user,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};