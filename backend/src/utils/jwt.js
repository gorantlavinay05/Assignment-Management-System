import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const signAuthToken = (user, options = {}) => {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    env.jwt.secret,
    {
      expiresIn: options.expiresIn || env.jwt.expiresIn,
    }
  );
};

export const verifyAuthToken = (token) => {
  return jwt.verify(token, env.jwt.secret);
};
