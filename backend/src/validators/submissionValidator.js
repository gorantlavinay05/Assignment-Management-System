import { parsePositiveIntId } from './groupValidator.js';

export const validateStartConfirmationInput = (body = {}) => {
  if (body.group_id === undefined || body.group_id === null || body.group_id === '') {
    return { group_id: null };
  }
  return {
    group_id: parsePositiveIntId(body.group_id, 'group_id'),
  };
};
