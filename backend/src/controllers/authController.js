import env from '../config/env.js';
import {
  getCurrentUser,
  loginUser,
  registerStudent,
} from '../services/authService.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../validators/authValidator.js';

const getCookieOptions = () => {
  const sameSite = env.auth.cookieSameSite;
  const secure = env.nodeEnv === 'production' || sameSite === 'none';
  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
};

export const register = async (req, res, next) => {
  try {
    const input = validateRegisterInput(req.body);
    const user = await registerStudent(input);
    res.status(201).json({
      status: 'ok',
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const input = validateLoginInput(req.body);
    const { user, token } = await loginUser(input);

    res.cookie(env.auth.cookieName, token, getCookieOptions());
    res.status(200).json({
      status: 'ok',
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const logout = (req, res) => {
  const { maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(env.auth.cookieName, clearOptions);
  res.status(200).json({
    status: 'ok',
    message: 'Logged out successfully',
  });
};

export const me = async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user.id);
    res.status(200).json({
      status: 'ok',
      user,
    });
  } catch (err) {
    next(err);
  }
};
