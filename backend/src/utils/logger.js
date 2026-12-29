import pino from 'pino';
import { env } from '../config/environment.js';

const redactPaths = [
  'req.headers.authorization',
  'req.headers.cookie',
  'password',
  'passwordHash',
  'token',
  'secret',
  'encryptedValue',
  'JWT_SECRET',
  'SECRET_ENCRYPTION_KEY',
];

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  redact: {
    paths: redactPaths,
    censor: '[REDACTED]',
  },
  base: {
    service: 'isocloud-backend',
    env: env.NODE_ENV,
  },
});
