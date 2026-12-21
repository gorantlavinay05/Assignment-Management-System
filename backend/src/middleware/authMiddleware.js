import env from '../config/env.js';
import AppError from '../utils/appError.js';
import { verifyAuthToken } from '../utils/jwt.js';

export const authenticate = (req, res, next) => {
  try {
    const token = req.cookies?.[env.auth.cookieName];
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const decoded = verifyAuthToken(token);
    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || !decoded.role) {
      return next(new AppError('Invalid authentication token', 401));
    }

    req.user = {
      id: userId,
      role: decoded.role,
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token expired', 401));
    }
    return next(new AppError('Invalid authentication token', 401));
  }
};

export const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    return next();
  };
};
