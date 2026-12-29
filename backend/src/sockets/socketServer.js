import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { securityConfig } from '../config/security.config.js';
import { User } from '../models/User.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: securityConfig.frontendUrl,
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || '');
      const token = socket.handshake.auth?.token || cookies[securityConfig.cookieName];
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, securityConfig.jwtSecret);
      const user = await User.findById(decoded.sub);
      if (!user || user.tokenVersion !== decoded.tv) {
        return next(new Error('Invalid session'));
      }

      socket.data.userId = String(user._id);
      socket.data.tenantId = String(user.tenantId);
      next();
    } catch {
      next(new Error('Socket authentication failed'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const tenantRoom = `tenant:${socket.data.tenantId}`;
    socket.join(tenantRoom);
    logger.debug({ userId: socket.data.userId, tenantRoom }, 'Socket connected');

    socket.on('join:tenant', (requestedTenantId) => {
      if (String(requestedTenantId) !== socket.data.tenantId) {
        socket.emit('error', { code: 'FORBIDDEN', message: 'Cannot join another tenant room' });
        return;
      }
      socket.join(tenantRoom);
    });
  });

  return ioInstance;
}

export function emitToTenant(tenantId, event, payload) {
  if (!ioInstance || !tenantId) return;
  ioInstance.to(`tenant:${String(tenantId)}`).emit(event, payload);
}

export function getSocketServer() {
  return ioInstance;
}
