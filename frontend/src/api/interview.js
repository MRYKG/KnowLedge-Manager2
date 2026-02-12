import api from './index.js';

export const interviewAPI = {
  // Upload single interview file
  uploadSingleFile: (formData) => api.post('/api/v1/audio/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Upload multiple interview files
  uploadMultipleFiles: (formData) => api.post('/api/v1/audio/files', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Get all interviews
  getInterviews: () => api.get('/api/v1/interviews'),
  
  // Get interview by ID
  getInterviewById: (id) => api.get(`/api/v1/interviews/${id}`),
  
  // Update interview
  updateInterview: (id, data) => api.put(`/api/v1/interviews/${id}`, data),
  
  // Delete interview
  deleteInterview: (id) => api.delete(`/api/v1/interviews/${id}`)
};