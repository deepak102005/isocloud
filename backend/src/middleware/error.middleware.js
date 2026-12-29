import { ZodError } from 'zod';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(_req, res) {
  return sendError(res, {
    status: 404,
    message: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return sendError(res, {
      status: 400,
      message: 'Request validation failed',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  if (err?.code === 11000) {
    return sendError(res, {
      status: 409,
      message: 'A record with this identifier already exists',
      code: 'DUPLICATE_KEY',
    });
  }

  const status = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  if (status >= 500) {
    logger.error({ err: err.message, path: req.path, method: req.method }, 'Unhandled server error');
  }

  return sendError(res, {
    status,
    message: status >= 500 ? 'Internal server error' : err.message,
    code,
    details: status < 500 ? err.details : undefined,
  });
}
