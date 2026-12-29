import { FunctionModel } from '../models/FunctionModel.js';
import { FunctionVersion } from '../models/FunctionVersion.js';
import { Deployment } from '../models/Deployment.js';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors.js';
import { scopeToTenant } from '../security/TenantIsolation.js';

export const DEFAULT_JS_TEMPLATE = `export default function handler(request) {
  console.log("Function executed successfully");

  return {
    status: 200,
    body: {
      message: "Hello from IsoCloud!",
      timestamp: new Date().toISOString(),
      input: request.body ?? null
    }
  };
}`;

export function slugifyFunctionName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

export async function listFunctions(tenantId, { search = '', status = '' } = {}) {
  const filter = scopeToTenant(tenantId);
  if (status && ['draft', 'deployed', 'disabled'].includes(status)) {
    filter.status = status;
  }
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  return FunctionModel.find(filter)
    .populate('activeDeploymentId')
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getFunctionById(tenantId, functionId) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenantId, { _id: functionId }))
    .populate('activeDeploymentId')
    .lean();
  if (!fn) {
    throw new NotFoundError('Function not found');
  }
  return fn;
}

export async function createFunction(tenant, userId, input) {
  const existingCount = await FunctionModel.countDocuments({ tenantId: tenant._id });
  if (existingCount >= tenant.resourceQuotas.maxFunctions) {
    throw new ForbiddenError('Tenant function quota reached', 'QUOTA_EXCEEDED');
  }

  const slug = input.slug ? slugifyFunctionName(input.slug) : slugifyFunctionName(input.name);
  const duplicate = await FunctionModel.findOne({ tenantId: tenant._id, slug });
  if (duplicate) {
    throw new ConflictError(`Function slug "${slug}" already exists in this tenant`);
  }

  const fn = await FunctionModel.create({
    tenantId: tenant._id,
    ownerId: userId,
    name: input.name,
    slug,
    description: input.description ?? '',
    language: input.language ?? 'javascript',
    sourceCode: input.sourceCode ?? DEFAULT_JS_TEMPLATE,
    runtimeConfig: {
      memoryLimitMb: Math.min(input.runtimeConfig?.memoryLimitMb ?? 64, tenant.resourceQuotas.maxMemoryMb),
      timeoutMs: Math.min(input.runtimeConfig?.timeoutMs ?? 500, tenant.resourceQuotas.maxTimeoutMs),
    },
    permissions: {
      allowKv: input.permissions?.allowKv ?? true,
      allowSecrets: input.permissions?.allowSecrets ?? false,
      allowFetch: input.permissions?.allowFetch ?? false,
      allowedDomains: input.permissions?.allowedDomains ?? [],
    },
    status: 'draft',
  });

  return fn.toJSON();
}

export async function updateFunction(tenant, functionId, updates) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenant._id, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Function not found');
  }

  if (updates.name !== undefined) fn.name = updates.name;
  if (updates.description !== undefined) fn.description = updates.description;
  if (updates.language !== undefined) fn.language = updates.language;
  if (updates.sourceCode !== undefined) fn.sourceCode = updates.sourceCode;

  if (updates.runtimeConfig) {
    if (updates.runtimeConfig.memoryLimitMb !== undefined) {
      fn.runtimeConfig.memoryLimitMb = Math.min(updates.runtimeConfig.memoryLimitMb, tenant.resourceQuotas.maxMemoryMb);
    }
    if (updates.runtimeConfig.timeoutMs !== undefined) {
      fn.runtimeConfig.timeoutMs = Math.min(updates.runtimeConfig.timeoutMs, tenant.resourceQuotas.maxTimeoutMs);
    }
  }

  if (updates.permissions) {
    if (updates.permissions.allowKv !== undefined) fn.permissions.allowKv = updates.permissions.allowKv;
    if (updates.permissions.allowSecrets !== undefined) fn.permissions.allowSecrets = updates.permissions.allowSecrets;
    if (updates.permissions.allowFetch !== undefined) fn.permissions.allowFetch = updates.permissions.allowFetch;
    if (updates.permissions.allowedDomains !== undefined) {
      fn.permissions.allowedDomains = updates.permissions.allowedDomains;
    }
  }

  await fn.save();
  return fn.toJSON();
}

export async function deleteFunction(tenantId, functionId) {
  const fn = await FunctionModel.findOneAndDelete(scopeToTenant(tenantId, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Function not found');
  }
  await Promise.all([
    FunctionVersion.deleteMany({ tenantId, functionId }),
    Deployment.deleteMany({ tenantId, functionId }),
  ]);
  return fn.toJSON();
}

export async function listFunctionVersions(tenantId, functionId) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenantId, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Function not found');
  }
  return FunctionVersion.find({ tenantId, functionId }).sort({ version: -1 }).lean();
}
