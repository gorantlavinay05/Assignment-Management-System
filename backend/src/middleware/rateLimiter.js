import { rateLimit } from 'express-rate-limit';

export const createLoginRateLimiter = (maxAttempts = 10, windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    max: maxAttempts,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        status: 'error',
        message: 'Too many login attempts. Please try again later.',
      });
    },
  });

export const loginRateLimiter = createLoginRateLimiter();
