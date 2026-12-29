import { listSecrets, createSecret, updateSecret, deleteSecret } from '../services/secret.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res, next) {
  try {
    const secrets = await listSecrets(req.tenantId, { functionId: req.query.functionId });
    return sendSuccess(res, { data: { secrets } });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const secret = await createSecret(req.tenant, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Secret created successfully',
      data: { secret },
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const secret = await updateSecret(req.tenantId, req.params.id, req.body);
    return sendSuccess(res, {
      message: 'Secret updated successfully',
      data: { secret },
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteSecret(req.tenantId, req.params.id);
    return sendSuccess(res, { message: 'Secret deleted successfully' });
  } catch (err) {
    next(err);
  }
}
