import { apiClient } from './client.js';

export const submissionApi = {
  getStatus: (assignmentId) =>
    apiClient.get(`/assignments/${assignmentId}/confirmation`),
  start: (assignmentId, payload = {}) =>
    apiClient.post(`/assignments/${assignmentId}/confirmation/start`, payload),
  confirm: (assignmentId) =>
    apiClient.post(`/assignments/${assignmentId}/confirmation/confirm`),
  acknowledgeGroup: (assignmentId, groupId) =>
    apiClient.post(`/assignments/${assignmentId}/groups/${groupId}/acknowledge`),
};
