import AppError from '../utils/appError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_REGEX = /^[A-Z0-9_-]{2,50}$/;

export const normalizeEmail = (email) => String(email).trim().toLowerCase();

export const normalizeStudentCode = (code) => String(code).trim().toUpperCase();

export const validatePasswordStrength = (password) => {
  if (typeof password !== 'string') {
    throw new AppError('Password must be a string', 400);
  }
  if (password.length < 8 || password.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters', 400);
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new AppError(
      'Password must include at least one letter and one number',
      400
    );
  }
};

export const validateRegisterInput = (body = {}) => {
  const { name, email, password } = body;
  const rawStudentCode = body.student_code ?? body.studentCode;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new AppError('Name is required (minimum 2 characters)', 400);
  }
  if (name.trim().length > 120) {
    throw new AppError('Name must not exceed 120 characters', 400);
  }

  if (!email || typeof email !== 'string') {
    throw new AppError('Email is required', 400);
  }
  const normalizedEmail = normalizeEmail(email);
  if (normalizedEmail.length > 255 || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address', 400);
  }

  let normalizedStudentCode = null;
  if (rawStudentCode !== undefined && rawStudentCode !== null && String(rawStudentCode).trim() !== '') {
    if (typeof rawStudentCode !== 'string') {
      throw new AppError('Student ID must be a string', 400);
    }
    normalizedStudentCode = normalizeStudentCode(rawStudentCode);
    if (!STUDENT_CODE_REGEX.test(normalizedStudentCode)) {
      throw new AppError(
        'Student ID must be 2-50 characters (letters, numbers, hyphens, underscores)',
        400
      );
    }
  }

  if (!password) {
    throw new AppError('Password is required', 400);
  }
  validatePasswordStrength(password);

  return {
    name: name.trim(),
    email: normalizedEmail,
    student_code: normalizedStudentCode,
    password,
  };
};

export const validateLoginInput = (body = {}) => {
  const { email, password } = body;

  if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address', 400);
  }

  return {
    email: normalizedEmail,
    password,
  };
};
