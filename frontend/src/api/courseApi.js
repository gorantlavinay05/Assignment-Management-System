import { apiClient } from './client.js';

export const courseApi = {
  list: () => apiClient.get('/courses'),
  getById: (id) => apiClient.get(`/courses/${id}`),
  create: (payload) => apiClient.post('/courses', payload),
  update: (id, payload) => apiClient.patch(`/courses/${id}`, payload),
  remove: (id) => apiClient.delete(`/courses/${id}`),
  listStudents: (id) => apiClient.get(`/courses/${id}/students`),
  enrollStudent: (id, payload) => apiClient.post(`/courses/${id}/students`, payload),
  removeStudent: (id, studentId) =>
    apiClient.delete(`/courses/${id}/students/${studentId}`),
  analytics: (id) => apiClient.get(`/courses/${id}/analytics`),
};
