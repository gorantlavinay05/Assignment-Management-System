import { apiClient } from './client.js';

export const analyticsApi = {
  overview: () => apiClient.get('/analytics/overview'),
  assignments: () => apiClient.get('/analytics/assignments'),
  assignmentDetail: (id) => apiClient.get(`/analytics/assignments/${id}`),
  groups: () => apiClient.get('/analytics/groups'),
  students: () => apiClient.get('/analytics/students'),
};
