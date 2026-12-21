import bcrypt from 'bcryptjs';
import env from '../config/env.js';

export const hashPassword = async (plainPassword) => {
  return bcrypt.hash(plainPassword, env.auth.bcryptSaltRounds);
};

export const comparePassword = async (plainPassword, passwordHash) => {
  return bcrypt.compare(plainPassword, passwordHash);
};
