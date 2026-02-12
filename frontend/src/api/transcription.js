import api from './index.js';

export const transcriptionAPI = {
  getTranscripts: () => api.get('/api/v1/transcripts'),
  uploadAudio: (formData) => api.post('/api/v1/upload/audio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getTranscriptById: (id) => api.get(`/api/v1/transcripts/${id}`),
  deleteTranscript: (id) => api.delete(`/api/v1/transcripts/${id}`),
};