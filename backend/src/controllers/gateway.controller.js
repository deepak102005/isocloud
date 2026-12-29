import jwt from 'jsonwebtoken';
import { securityConfig } from '../config/security.config.js';
import { extractTokenFromRequest } from '../middleware/auth.middleware.js';
import { executeGatewayDeployment } from '../services/execution.service.js';
import { sendError } from '../utils/apiResponse.js';

function resolveOptionalTenantId(req) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) return null;
    const decoded = jwt.verify(token, securityConfig.jwtSecret);
    return decoded?.tid || null;
  } catch {
    return null;
  }
}

export async function handleGatewayRequest(req, res, next) {
  try {
    const { tenant: tenantSlug, slug: functionSlug } = req.params;
    const authenticatedTenantId = resolveOptionalTenantId(req);

    const requestPayload = {
      method: req.method,
      path: req.path,
      query: req.query,
      headers: {
        'content-type': req.get('content-type') || 'application/json',
        'user-agent': req.get('user-agent') || '',
      },
      body: req.body ?? null,
    };

    const outcome = await executeGatewayDeployment({
      tenantSlug,
      functionSlug,
      requestPayload,
      authenticatedTenantId,
    });

    if (!outcome.success) {
      const status =
        outcome.error?.code === 'EXECUTION_TIMEOUT' || outcome.error?.code === 'EXECUTION_DEADLINE_EXCEEDED'
          ? 504
          : 500;
      return sendError(res, {
        status,
        message: outcome.error?.message || 'Function execution failed',
        code: outcome.error?.code || 'RUNTIME_ERROR',
      });
    }

    const { status = 200, headers = {}, body } = outcome.response || {};
    res.setHeader('x-isocloud-execution-id', outcome.executionId);
    for (const [k, v] of Object.entries(headers)) {
      if (!['transfer-encoding', 'content-length', 'connection'].includes(k.toLowerCase())) {
        res.setHeader(k, v);
      }
    }

    return res.status(status).json(body);
  } catch (err) {
    next(err);
  }
}
