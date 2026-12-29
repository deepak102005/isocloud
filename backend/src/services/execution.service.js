import { FunctionModel } from '../models/FunctionModel.js';
import { FunctionVersion } from '../models/FunctionVersion.js';
import { Deployment } from '../models/Deployment.js';
import { Tenant } from '../models/Tenant.js';
import { Invocation } from '../models/Invocation.js';
import { Telemetry } from '../models/Telemetry.js';
import { ExecutionLog } from '../models/ExecutionLog.js';
import { KVRecord } from '../models/KVRecord.js';
import { workerSupervisor } from '../runtime/index.js';
import { resolveFunctionSecretsMap } from './secret.service.js';
import { securityConfig } from '../config/security.config.js';
import { emitToTenant } from '../sockets/socketServer.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

async function loadKvSnapshot(tenantId, allowKv) {
  if (!allowKv) return undefined;
  const records = await KVRecord.find({
    tenantId,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  })
    .limit(500)
    .lean();

  const snapshot = {};
  for (const r of records) {
    snapshot[r.key] = r.value;
  }
  return snapshot;
}

async function applyKvMutations(tenantId, mutations = []) {
  for (const mut of mutations) {
    if (mut.op === 'set') {
      await KVRecord.findOneAndUpdate(
        { tenantId, key: mut.key },
        { $set: { value: mut.value } },
        { upsert: true }
      );
    } else if (mut.op === 'delete') {
      await KVRecord.deleteOne({ tenantId, key: mut.key });
    }
  }
}

async function persistExecutionRecords({ tenantId, functionId, deploymentId, outcome }) {
  const status = outcome.success
    ? 'success'
    : outcome.error?.code === 'EXECUTION_TIMEOUT' || outcome.error?.code === 'EXECUTION_DEADLINE_EXCEEDED'
      ? 'timeout'
      : 'error';

  const metrics = outcome.metrics || {};

  const invocation = await Invocation.create({
    tenantId,
    functionId,
    deploymentId: deploymentId || null,
    executionId: outcome.executionId,
    status,
    executionTimeMs: metrics.executionTimeMs ?? null,
    initializationTimeMs: metrics.initializationTimeMs ?? null,
    totalDurationMs: metrics.totalDurationMs ?? 0,
    heapMemoryBytes: metrics.heapMemoryBytes ?? null,
    cpuTimeMs: metrics.cpuTimeMs ?? null,
    coldStart: metrics.warmWorker === false,
    errorCode: outcome.success ? null : outcome.error?.code ?? 'RUNTIME_ERROR',
  });

  try {
    await Telemetry.create({
      timestamp: invocation.timestamp,
      metadata: { tenantId, functionId },
      executionTimeMs: metrics.executionTimeMs ?? null,
      memoryUsageBytes: metrics.heapMemoryBytes ?? null,
      cpuTimeMs: metrics.cpuTimeMs ?? null,
      status,
    });
  } catch {
    // Telemetry write should not fail function response
  }

  if (Array.isArray(outcome.logs) && outcome.logs.length > 0) {
    const logDocs = outcome.logs.map((l) => ({
      tenantId,
      functionId,
      executionId: outcome.executionId,
      level: l.level || 'INFO',
      message: l.message,
      status,
      timestamp: l.timestamp ? new Date(l.timestamp) : new Date(),
    }));
    await ExecutionLog.insertMany(logDocs);
    emitToTenant(tenantId, 'logs:new', { functionId: String(functionId), logs: logDocs });
  } else if (!outcome.success && outcome.error?.message) {
    const errLog = await ExecutionLog.create({
      tenantId,
      functionId,
      executionId: outcome.executionId,
      level: 'ERROR',
      message: `${outcome.error.code}: ${outcome.error.message}`,
      status,
    });
    emitToTenant(tenantId, 'logs:new', { functionId: String(functionId), logs: [errLog.toJSON()] });
  }

  await FunctionModel.findByIdAndUpdate(functionId, {
    lastExecutedAt: new Date(),
    lastExecutionStatus: status,
  });

  const eventName =
    status === 'success'
      ? 'execution:completed'
      : status === 'timeout'
        ? 'execution:timeout'
        : 'execution:failed';

  emitToTenant(tenantId, eventName, {
    executionId: outcome.executionId,
    functionId: String(functionId),
    status,
    metrics,
    error: outcome.error ?? null,
  });

  emitToTenant(tenantId, 'telemetry:update', {
    functionId: String(functionId),
    timestamp: invocation.timestamp,
    executionTimeMs: metrics.executionTimeMs ?? null,
    heapMemoryBytes: metrics.heapMemoryBytes ?? null,
    status,
  });

  return invocation;
}

export async function executeFunctionTest(tenant, functionId, { sourceCode, language, request = {} } = {}) {
  const fn = await FunctionModel.findOne({ tenantId: tenant._id, _id: functionId });
  if (!fn) {
    throw new NotFoundError('Function not found');
  }

  emitToTenant(tenant._id, 'execution:started', {
    functionId: String(fn._id),
    mode: 'test',
  });

  const [kvSnapshot, secretsSnapshot] = await Promise.all([
    loadKvSnapshot(tenant._id, fn.permissions?.allowKv),
    fn.permissions?.allowSecrets ? resolveFunctionSecretsMap(tenant._id, fn._id) : Promise.resolve(undefined),
  ]);

  const outcome = await workerSupervisor.execute({
    tenantId: String(tenant._id),
    payload: {
      sourceCode: sourceCode ?? fn.sourceCode,
      language: language ?? fn.language,
      request,
      memoryLimitMb: fn.runtimeConfig?.memoryLimitMb,
      timeoutMs: fn.runtimeConfig?.timeoutMs,
      kvSnapshot,
      secretsSnapshot,
    },
  });

  if (outcome.kvMutations?.length) {
    await applyKvMutations(tenant._id, outcome.kvMutations);
  }

  await persistExecutionRecords({
    tenantId: tenant._id,
    functionId: fn._id,
    deploymentId: null,
    outcome,
  });

  return outcome;
}

export async function executeGatewayDeployment({
  tenantSlug,
  functionSlug,
  requestPayload,
  authenticatedTenantId = null,
}) {
  const tenant = await Tenant.findOne({ slug: tenantSlug, status: 'active' });
  if (!tenant) {
    throw new NotFoundError('Tenant not found');
  }

  const fn = await FunctionModel.findOne({ tenantId: tenant._id, slug: functionSlug });
  if (!fn || !fn.activeDeploymentId) {
    throw new NotFoundError('Deployed function not found');
  }

  const deployment = await Deployment.findOne({
    _id: fn.activeDeploymentId,
    tenantId: tenant._id,
    status: 'active',
  });
  if (!deployment) {
    throw new NotFoundError('Active deployment not found or disabled');
  }

  const isSameTenant = authenticatedTenantId && String(authenticatedTenantId) === String(tenant._id);
  if (!isSameTenant) {
    if (deployment.visibility !== 'public') {
      throw new ForbiddenError('Authentication required to invoke private deployment', 'PRIVATE_DEPLOYMENT');
    }
    if (!securityConfig.publicExecutionEnabled) {
      throw new ForbiddenError(
        'Public untrusted execution is disabled until OS-level isolation controls are enabled',
        'PUBLIC_EXECUTION_DISABLED'
      );
    }
  }

  const version = await FunctionVersion.findOne({ _id: deployment.versionId, tenantId: tenant._id });
  if (!version) {
    throw new NotFoundError('Immutable function version not found');
  }

  emitToTenant(tenant._id, 'execution:started', {
    functionId: String(fn._id),
    deploymentId: String(deployment._id),
    mode: 'gateway',
  });

  const [kvSnapshot, secretsSnapshot] = await Promise.all([
    loadKvSnapshot(tenant._id, fn.permissions?.allowKv),
    fn.permissions?.allowSecrets ? resolveFunctionSecretsMap(tenant._id, fn._id) : Promise.resolve(undefined),
  ]);

  const outcome = await workerSupervisor.execute({
    tenantId: String(tenant._id),
    payload: {
      compiledCode: version.compiledCode,
      language: version.language,
      request: requestPayload,
      memoryLimitMb: fn.runtimeConfig?.memoryLimitMb,
      timeoutMs: fn.runtimeConfig?.timeoutMs,
      kvSnapshot,
      secretsSnapshot,
    },
  });

  if (outcome.kvMutations?.length) {
    await applyKvMutations(tenant._id, outcome.kvMutations);
  }

  await persistExecutionRecords({
    tenantId: tenant._id,
    functionId: fn._id,
    deploymentId: deployment._id,
    outcome,
  });

  return outcome;
}
