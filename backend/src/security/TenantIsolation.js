export function scopeToTenant(tenantId, filter = {}) {
  if (!tenantId) {
    throw new Error('Tenant context is required for scoped queries');
  }
  return { ...filter, tenantId };
}
