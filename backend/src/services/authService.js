import { query } from '../config/db.js';
import AppError from '../utils/appError.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { signAuthToken } from '../utils/jwt.js';

const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7k9g5mG3x9Z8m0v8nJ5m5l8J4H2W8xK';

const toSafeUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  student_code: row.student_code,
  role: row.role,
  created_at: row.created_at,
  updated_at: row.updated_at,
});

export const registerStudent = async ({ name, email, student_code, password }) => {
  const existing = await query(
    `SELECT email, student_code
     FROM users
     WHERE email = $1 OR ($2::varchar IS NOT NULL AND student_code = $2)`,
    [email, student_code]
  );

  if (existing.rows.length > 0) {
    const match = existing.rows[0];
    if (match.email === email) {
      throw new AppError('Email is already registered', 409);
    }
    throw new AppError('Student ID is already registered', 409);
  }

  const passwordHash = await hashPassword(password);

  try {
    const { rows } = await query(
      `INSERT INTO users (name, email, student_code, password_hash, role)
       VALUES ($1, $2, $3, $4, 'student')
       RETURNING id, name, email, student_code, role, created_at, updated_at`,
      [name, email, student_code, passwordHash]
    );
    return toSafeUser(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      if (err.constraint && err.constraint.includes('student_code')) {
        throw new AppError('Student ID is already registered', 409);
      }
      throw new AppError('Email is already registered', 409);
    }
    throw err;
  }
};

export const loginUser = async ({ email, password }) => {
  const { rows } = await query(
    `SELECT id, name, email, student_code, password_hash, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  const user = rows[0];
  if (!user) {
    await comparePassword(password, DUMMY_BCRYPT_HASH);
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await comparePassword(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAuthToken(user);
  return {
    user: toSafeUser(user),
    token,
  };
};

export const getCurrentUser = async (userId) => {
  const { rows } = await query(
    `SELECT id, name, email, student_code, role, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User account not found', 404);
  }

  return toSafeUser(rows[0]);
};
