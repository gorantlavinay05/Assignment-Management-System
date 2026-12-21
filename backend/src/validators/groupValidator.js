import AppError from '../utils/appError.js';
import {
  normalizeEmail,
  normalizeStudentCode,
} from './authValidator.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_REGEX = /^[A-Z0-9_-]{2,50}$/;

export const parsePositiveIntId = (rawId, label = 'ID') => {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return num;
};

export const validateCreateGroupInput = (body = {}) => {
  const { name } = body;
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new AppError('Group name is required (minimum 2 characters)', 400);
  }
  if (name.trim().length > 120) {
    throw new AppError('Group name must not exceed 120 characters', 400);
  }
  return { name: name.trim() };
};

export const validateUpdateGroupInput = (body = {}) => {
  return validateCreateGroupInput(body);
};

export const validateAddMemberInput = (body = {}) => {
  const rawEmail = body.email;
  const rawStudentCode = body.student_code ?? body.studentCode;

  const hasEmail =
    rawEmail !== undefined && rawEmail !== null && String(rawEmail).trim() !== '';
  const hasStudentCode =
    rawStudentCode !== undefined &&
    rawStudentCode !== null &&
    String(rawStudentCode).trim() !== '';

  if (!hasEmail && !hasStudentCode) {
    throw new AppError('Provide either student email or student_code', 400);
  }

  if (hasEmail) {
    if (typeof rawEmail !== 'string') {
      throw new AppError('Email must be a string', 400);
    }
    const email = normalizeEmail(rawEmail);
    if (email.length > 255 || !EMAIL_REGEX.test(email)) {
      throw new AppError('Please provide a valid email address', 400);
    }
    return { email, student_code: null };
  }

  if (typeof rawStudentCode !== 'string') {
    throw new AppError('Student ID must be a string', 400);
  }
  const student_code = normalizeStudentCode(rawStudentCode);
  if (!STUDENT_CODE_REGEX.test(student_code)) {
    throw new AppError(
      'Student ID must be 2-50 characters (letters, numbers, hyphens, underscores)',
      400
    );
  }
  return { email: null, student_code };
};
