import api from './index.js';

export const tasksAPI = {
  getTasks: () => api.get('/api/v1/tasks'),
  createTask: (taskData) => api.post('/api/v1/tasks', taskData),
  updateTask: (id, taskData) => api.put(`/api/v1/tasks/${id}`, taskData),
  deleteTask: (id) => api.delete(`/api/v1/tasks/${id}`),
  getTaskById: (id) => api.get(`/api/v1/tasks/${id}`),
};