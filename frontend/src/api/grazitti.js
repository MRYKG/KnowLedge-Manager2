import api from './index.js';

export const grazittiAPI = {
  getUsers: () => api.get('/api/v1/grazitti/users'),
  getUserInfo: (id) => api.get(`/api/v1/grazitti/users/${id}`),
  updateUserInfo: (id, userData) => api.put(`/api/v1/grazitti/users/${id}`, userData),
};