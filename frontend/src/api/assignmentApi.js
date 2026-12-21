import { apiClient } from './client.js';

export const assignmentApi = {
  list: () => apiClient.get('/assignments'),
  getById: (id) => apiClient.get(`/assignments/${id}`),
  create: (payload) => apiClient.post('/assignments', payload),
  update: (id, payload) => apiClient.patch(`/assignments/${id}`, payload),
};
