import { assignmentApi } from '../api/assignmentApi.js';
import { submissionApi } from '../api/submissionApi.js';

export const fetchAssignmentsWithConfirmations = async () => {
  const { assignments = [] } = await assignmentApi.list();
  if (assignments.length === 0) return [];

  const statuses = await Promise.all(
    assignments.map(async (assignment) => {
      try {
        const res = await submissionApi.getStatus(assignment.id);
        return {
          ...assignment,
          confirmation: res.confirmation,
          group_progress: res.group_progress || [],
        };
      } catch {
        return {
          ...assignment,
          confirmation: {
            status: 'not_started',
            step1_initiated_at: null,
            confirmed_at: null,
            is_late: false,
            timeliness: null,
          },
          group_progress: [],
        };
      }
    })
  );

  return statuses;
};
