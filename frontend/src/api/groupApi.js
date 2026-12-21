import { apiClient } from './client.js';

export const groupApi = {
  list: () => apiClient.get('/groups'),
  getById: (id) => apiClient.get(`/groups/${id}`),
  create: (payload) => apiClient.post('/groups', payload),
  update: (id, payload) => apiClient.patch(`/groups/${id}`, payload),
  addMember: (groupId, payload) =>
    apiClient.post(`/groups/${groupId}/members`, payload),
  removeMember: (groupId, userId) =>
    apiClient.delete(`/groups/${groupId}/members/${userId}`),
};
