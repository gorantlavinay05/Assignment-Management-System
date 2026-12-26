import AppError from '../utils/appError.js';
import {
  parsePositiveIntId,
  validateAddMemberInput,
} from './groupValidator.js';

const COURSE_CODE_REGEX = /^[A-Z0-9_-]{2,50}$/;

const validateCourseCode = (rawCode) => {
  if (!rawCode || typeof rawCode !== 'string') {
    throw new AppError('Course code is required', 400);
  }
  const code = rawCode.trim().toUpperCase();
  if (!COURSE_CODE_REGEX.test(code)) {
    throw new AppError(
      'Course code must be 2-50 characters (letters, numbers, hyphens, underscores)',
      400
    );
  }
  return code;
};

const validateCourseTitle = (rawTitle) => {
  if (!rawTitle || typeof rawTitle !== 'string' || rawTitle.trim().length < 2) {
    throw new AppError('Course title is required (minimum 2 characters)', 400);
  }
  const title = rawTitle.trim();
  if (title.length > 200) {
    throw new AppError('Course title must not exceed 200 characters', 400);
  }
  return title;
};

const validateCourseDescription = (rawDescription) => {
  if (rawDescription === undefined || rawDescription === null) {
    return null;
  }
  if (typeof rawDescription !== 'string') {
    throw new AppError('Course description must be a string', 400);
  }
  const trimmed = rawDescription.trim();
  return trimmed === '' ? null : trimmed;
};

export const validateCreateCourseInput = (body = {}) => ({
  code: validateCourseCode(body.code),
  title: validateCourseTitle(body.title),
  description: validateCourseDescription(body.description),
});

export const validateUpdateCourseInput = (body = {}) => {
  const updates = {};
  if (body.code !== undefined) {
    updates.code = validateCourseCode(body.code);
  }
  if (body.title !== undefined) {
    updates.title = validateCourseTitle(body.title);
  }
  if (body.description !== undefined) {
    updates.description = validateCourseDescription(body.description);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('At least one valid field is required for update', 400);
  }
  return updates;
};

export const validateEnrollStudentInput = (body = {}) =>
  validateAddMemberInput(body);

export { parsePositiveIntId };
