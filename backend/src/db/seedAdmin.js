import { closePool, query } from '../config/db.js';
import { hashPassword } from '../utils/password.js';
import {
  normalizeEmail,
  validatePasswordStrength,
} from '../validators/authValidator.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createAdmin = async () => {
  const name = process.env.ADMIN_NAME?.trim();
  const rawEmail = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || name.length < 2) {
    throw new Error('ADMIN_NAME environment variable is required (min 2 chars)');
  }
  if (!rawEmail || !EMAIL_REGEX.test(normalizeEmail(rawEmail))) {
    throw new Error('Valid ADMIN_EMAIL environment variable is required');
  }
  if (!password) {
    throw new Error('ADMIN_PASSWORD environment variable is required');
  }
  validatePasswordStrength(password);

  const email = normalizeEmail(rawEmail);
  const existing = await query('SELECT id, role FROM users WHERE email = $1', [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new Error(`Account already exists for ${email}`);
  }

  const passwordHash = await hashPassword(password);
  const { rows } = await query(
    `INSERT INTO users (name, email, student_code, password_hash, role)
     VALUES ($1, $2, NULL, $3, 'admin')
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash]
  );

  console.log(
    `Admin account created: id=${rows[0].id}, email=${rows[0].email}, role=${rows[0].role}`
  );
};

(async () => {
  try {
    await createAdmin();
  } catch (err) {
    console.error('Admin provisioning failed:', err.message);
    process.exitCode = 1;
  } finally {
    await closePool().catch(() => {});
  }
})();
