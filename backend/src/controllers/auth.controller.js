import { securityConfig } from '../config/security.config.js';
import { env } from '../config/environment.js';
import {
  registerUser,
  loginUser,
  revokeUserSessions,
  updateUserProfile,
  changeUserPassword,
} from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

function setAuthCookie(res, token) {
  res.cookie(securityConfig.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body);
    setAuthCookie(res, result.token);
    return sendSuccess(res, {
      status: 201,
      message: 'Account created successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    setAuthCookie(res, result.token);
    return sendSuccess(res, {
      status: 200,
      message: 'Logged in successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user) {
      await revokeUserSessions(req.user._id);
    }
    res.clearCookie(securityConfig.cookieName, { path: '/' });
    return sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  return sendSuccess(res, {
    data: {
      user: req.user.toJSON(),
      tenant: req.tenant.toJSON(),
    },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const user = await updateUserProfile(req.user._id, req.body);
    return sendSuccess(res, { message: 'Profile updated', data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const newToken = await changeUserPassword(req.user._id, req.body);
    setAuthCookie(res, newToken);
    return sendSuccess(res, { message: 'Password updated successfully', data: { token: newToken } });
  } catch (err) {
    next(err);
  }
}
