import { Secret } from '../models/Secret.js';
import { FunctionModel } from '../models/FunctionModel.js';
import { encryptSecret, decryptSecret } from '../security/SecretEncryption.js';
import { scopeToTenant } from '../security/TenantIsolation.js';
import { NotFoundError, ForbiddenError } from '../utils/errors.js';

export async function listSecrets(tenantId, { functionId } = {}) {
  const filter = scopeToTenant(tenantId);
  if (functionId) filter.functionId = functionId;

  const secrets = await Secret.find(filter)
    .populate('functionId', 'name slug')
    .sort({ updatedAt: -1 })
    .lean();

  return secrets.map((s) => ({
    _id: s._id,
    tenantId: s.tenantId,
    functionId: s.functionId,
    name: s.name,
    maskedValue: '••••••••••••',
    keyVersion: s.keyVersion,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  }));
}

export async function createSecret(tenant, { functionId, name, value }) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenant._id, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Target function not found');
  }

  const count = await Secret.countDocuments({ tenantId: tenant._id });
  if (count >= tenant.resourceQuotas.maxSecrets) {
    throw new ForbiddenError('Tenant secrets quota reached', 'QUOTA_EXCEEDED');
  }

  const encrypted = encryptSecret(value);
  const secret = await Secret.create({
    tenantId: tenant._id,
    functionId: fn._id,
    name,
    ...encrypted,
  });

  return {
    _id: secret._id,
    tenantId: secret.tenantId,
    functionId: secret.functionId,
    name: secret.name,
    maskedValue: '••••••••••••',
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt,
  };
}

export async function updateSecret(tenantId, secretId, { value }) {
  const encrypted = encryptSecret(value);
  const updated = await Secret.findOneAndUpdate(
    scopeToTenant(tenantId, { _id: secretId }),
    { $set: encrypted },
    { new: true }
  );

  if (!updated) {
    throw new NotFoundError('Secret not found');
  }

  return {
    _id: updated._id,
    tenantId: updated.tenantId,
    functionId: updated.functionId,
    name: updated.name,
    maskedValue: '••••••••••••',
    updatedAt: updated.updatedAt,
  };
}

export async function deleteSecret(tenantId, secretId) {
  const deleted = await Secret.findOneAndDelete(scopeToTenant(tenantId, { _id: secretId }));
  if (!deleted) {
    throw new NotFoundError('Secret not found');
  }
  return { _id: deleted._id, name: deleted.name };
}

export async function resolveFunctionSecretsMap(tenantId, functionId) {
  const docs = await Secret.find(scopeToTenant(tenantId, { functionId }))
    .select('+encryptedValue +initializationVector +authenticationTag')
    .lean();

  const map = {};
  for (const doc of docs) {
    map[doc.name] = decryptSecret(doc);
  }
  return map;
}
