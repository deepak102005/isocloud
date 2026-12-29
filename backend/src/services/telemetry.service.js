import { FunctionModel } from '../models/FunctionModel.js';
import { Deployment } from '../models/Deployment.js';
import { Invocation } from '../models/Invocation.js';
import { ExecutionLog } from '../models/ExecutionLog.js';
import { workerSupervisor } from '../runtime/index.js';
import { scopeToTenant } from '../security/TenantIsolation.js';

function getRangeStart(range = '24h') {
  const now = Date.now();
  switch (range) {
    case '1h':
      return new Date(now - 60 * 60 * 1000);
    case '6h':
      return new Date(now - 6 * 60 * 60 * 1000);
    case '7d':
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case '24h':
    default:
      return new Date(now - 24 * 60 * 60 * 1000);
  }
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

export async function getDashboardSummary(tenantId, { range = '24h' } = {}) {
  const since = getRangeStart(range);

  const [totalFunctions, activeDeployments, invocations, recentFunctions, recentLogs] = await Promise.all([
    FunctionModel.countDocuments(scopeToTenant(tenantId)),
    Deployment.countDocuments(scopeToTenant(tenantId, { status: 'active' })),
    Invocation.find(scopeToTenant(tenantId, { timestamp: { $gte: since } }))
      .sort({ timestamp: 1 })
      .lean(),
    FunctionModel.find(scopeToTenant(tenantId)).sort({ updatedAt: -1 }).limit(5).lean(),
    ExecutionLog.find(scopeToTenant(tenantId))
      .populate('functionId', 'name slug')
      .sort({ timestamp: -1 })
      .limit(10)
      .lean(),
  ]);

  const totalInvocations = invocations.length;
  const successCount = invocations.filter((i) => i.status === 'success').length;
  const timeoutCount = invocations.filter((i) => i.status === 'timeout').length;
  const latencies = invocations
    .map((i) => i.executionTimeMs)
    .filter((v) => typeof v === 'number')
    .sort((a, b) => a - b);
  const memories = invocations.map((i) => i.heapMemoryBytes).filter((v) => typeof v === 'number');

  const avgLatencyMs =
    latencies.length > 0 ? Number((latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2)) : 0;
  const avgMemoryBytes =
    memories.length > 0 ? Math.round(memories.reduce((a, b) => a + b, 0) / memories.length) : 0;
  const successRate = totalInvocations > 0 ? Number(((successCount / totalInvocations) * 100).toFixed(1)) : 0;

  return {
    metrics: {
      totalFunctions,
      activeDeployments,
      totalInvocations,
      avgLatencyMs,
      successRate,
      avgMemoryBytes,
      timeoutCount,
    },
    runtimeStatus: workerSupervisor.getStatus(),
    recentFunctions,
    recentLogs,
    chartSeries: invocations.slice(-50).map((i) => ({
      timestamp: i.timestamp,
      executionTimeMs: i.executionTimeMs ?? 0,
      heapMemoryBytes: i.heapMemoryBytes ?? 0,
      cpuTimeMs: i.cpuTimeMs ?? null,
      status: i.status,
      coldStart: i.coldStart,
    })),
  };
}

export async function getTelemetryData(tenantId, { functionId = null, range = '24h' } = {}) {
  const since = getRangeStart(range);
  const filter = scopeToTenant(tenantId, { timestamp: { $gte: since } });
  if (functionId) filter.functionId = functionId;

  const invocations = await Invocation.find(filter).sort({ timestamp: 1 }).limit(500).lean();

  const latencies = invocations
    .map((i) => i.executionTimeMs)
    .filter((v) => typeof v === 'number')
    .sort((a, b) => a - b);

  const total = invocations.length;
  const successCount = invocations.filter((i) => i.status === 'success').length;
  const failureCount = invocations.filter((i) => i.status === 'error').length;
  const timeoutCount = invocations.filter((i) => i.status === 'timeout').length;
  const coldStarts = invocations.filter((i) => i.coldStart).length;
  const warmStarts = total - coldStarts;

  return {
    summary: {
      totalInvocations: total,
      successCount,
      failureCount,
      timeoutCount,
      successRate: total > 0 ? Number(((successCount / total) * 100).toFixed(1)) : 0,
      p50LatencyMs: percentile(latencies, 50),
      p95LatencyMs: percentile(latencies, 95),
      p99LatencyMs: percentile(latencies, 99),
      coldStarts,
      warmStarts,
      activeExecutions: workerSupervisor.getStatus().queue.activeGlobal,
    },
    points: invocations.map((i) => ({
      timestamp: i.timestamp,
      executionTimeMs: i.executionTimeMs ?? null,
      initializationTimeMs: i.initializationTimeMs ?? null,
      totalDurationMs: i.totalDurationMs ?? 0,
      heapMemoryBytes: i.heapMemoryBytes ?? null,
      cpuTimeMs: i.cpuTimeMs ?? null,
      status: i.status,
      coldStart: i.coldStart,
    })),
  };
}

export async function getExecutionLogs(tenantId, { functionId = null, level = null, search = '', page = 1, limit = 50 } = {}) {
  const filter = scopeToTenant(tenantId);
  if (functionId) filter.functionId = functionId;
  if (level && ['INFO', 'DEBUG', 'WARN', 'ERROR'].includes(level)) filter.level = level;
  if (search) {
    filter.$or = [
      { message: { $regex: search, $options: 'i' } },
      { executionId: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Math.max(1, page) - 1) * limit;
  const [logs, total] = await Promise.all([
    ExecutionLog.find(filter)
      .populate('functionId', 'name slug')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ExecutionLog.countDocuments(filter),
  ]);

  return { logs, total, page, limit };
}
