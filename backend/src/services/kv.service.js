import { KVRecord } from '../models/KVRecord.js';
import { scopeToTenant } from '../security/TenantIsolation.js';
import { NotFoundError, ForbiddenError } from '../utils/errors.js';

export async function listKvRecords(tenantId, { search = '' } = {}) {
  const filter = scopeToTenant(tenantId);
  if (search) {
    filter.key = { $regex: search, $options: 'i' };
  }
  return KVRecord.find(filter).sort({ updatedAt: -1 }).lean();
}

export async function getKvRecord(tenantId, key) {
  const record = await KVRecord.findOne(scopeToTenant(tenantId, { key })).lean();
  if (!record) {
    throw new NotFoundError(`KV key "${key}" not found`);
  }
  return record;
}

export async function upsertKvRecord(tenant, key, value, ttlSeconds = null) {
  const existing = await KVRecord.findOne(scopeToTenant(tenant._id, { key }));
  if (!existing) {
    const count = await KVRecord.countDocuments({ tenantId: tenant._id });
    if (count >= tenant.resourceQuotas.maxKvKeys) {
      throw new ForbiddenError('Tenant KV storage quota reached', 'QUOTA_EXCEEDED');
    }
  }

  const expiresAt =
    typeof ttlSeconds === 'number' && ttlSeconds > 0
      ? new Date(Date.now() + ttlSeconds * 1000)
      : null;

  return KVRecord.findOneAndUpdate(
    scopeToTenant(tenant._id, { key }),
    { $set: { value, expiresAt } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
}

export async function deleteKvRecord(tenantId, key) {
  const deleted = await KVRecord.findOneAndDelete(scopeToTenant(tenantId, { key })).lean();
  if (!deleted) {
    throw new NotFoundError(`KV key "${key}" not found`);
  }
  return deleted;
}
