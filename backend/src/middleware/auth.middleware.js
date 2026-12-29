import jwt from 'jsonwebtoken';
import { securityConfig } from '../config/security.config.js';
import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

export function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[securityConfig.cookieName];
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new UnauthorizedError('Authentication token missing');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, securityConfig.jwtSecret);
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.tokenVersion !== decoded.tv) {
      throw new UnauthorizedError('Session is no longer valid');
    }

    const tenant = await Tenant.findById(user.tenantId);
    if (!tenant || tenant.status !== 'active') {
      throw new ForbiddenError('Tenant account is inactive or missing');
    }

    req.user = user;
    req.tenant = tenant;
    req.tenantId = tenant._id;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions for this action'));
    }
    next();
  };
}
