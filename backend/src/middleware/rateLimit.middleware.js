import rateLimit from 'express-rate-limit';
import { securityConfig } from '../config/security.config.js';
import { env } from '../config/environment.js';

const noopLimiter = (_req, _res, next) => next();

export const authRateLimiter =
  env.NODE_ENV === 'test'
    ? noopLimiter
    : rateLimit({
        windowMs: securityConfig.authRateLimit.windowMs,
        max: securityConfig.authRateLimit.max,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          message: 'Too many authentication attempts. Please try again later.',
          error: { code: 'RATE_LIMIT_EXCEEDED' },
        },
      });

export const apiRateLimiter =
  env.NODE_ENV === 'test'
    ? noopLimiter
    : rateLimit({
        windowMs: securityConfig.apiRateLimit.windowMs,
        max: securityConfig.apiRateLimit.max,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          message: 'API rate limit exceeded.',
          error: { code: 'RATE_LIMIT_EXCEEDED' },
        },
      });

export const gatewayRateLimiter =
  env.NODE_ENV === 'test'
    ? noopLimiter
    : rateLimit({
        windowMs: securityConfig.gatewayRateLimit.windowMs,
        max: securityConfig.gatewayRateLimit.max,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          message: 'Function gateway rate limit exceeded.',
          error: { code: 'RATE_LIMIT_EXCEEDED' },
        },
      });
