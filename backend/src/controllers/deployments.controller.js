import {
  listDeployments,
  rollbackDeployment,
  updateDeploymentStatus,
} from '../services/deployment.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res, next) {
  try {
    const deployments = await listDeployments(req.tenantId);
    return sendSuccess(res, { data: { deployments } });
  } catch (err) {
    next(err);
  }
}

export async function rollback(req, res, next) {
  try {
    const deployment = await rollbackDeployment(
      req.tenant,
      req.user._id,
      req.params.id,
      req.body?.versionId
    );
    return sendSuccess(res, {
      message: 'Deployment rolled back successfully',
      data: { deployment },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const deployment = await updateDeploymentStatus(req.tenantId, req.params.id, req.body.status);
    return sendSuccess(res, {
      message: 'Deployment status updated',
      data: { deployment },
    });
  } catch (err) {
    next(err);
  }
}
