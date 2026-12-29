import { StressTestJob } from '../models/StressTestJob.js';
import { FunctionModel } from '../models/FunctionModel.js';
import { executeFunctionTest } from './execution.service.js';
import { securityConfig } from '../config/security.config.js';
import { scopeToTenant } from '../security/TenantIsolation.js';
import { emitToTenant } from '../sockets/socketServer.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

const activeJobs = new Map();

function computeP95(latencies) {
  if (!latencies.length) return 0;
  const sorted = [...latencies].sort((a, b) => a - b);
  const idx = Math.ceil(0.95 * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

export async function startStressTest(tenant, userId, functionId, { totalRequests = 20, concurrency = 5, payload = {} } = {}) {
  const fn = await FunctionModel.findOne(scopeToTenant(tenant._id, { _id: functionId }));
  if (!fn) {
    throw new NotFoundError('Function not found');
  }

  const boundedRequests = Math.min(Math.max(1, totalRequests), securityConfig.maxStressTestRequests);
  const boundedConcurrency = Math.min(
    Math.max(1, concurrency),
    securityConfig.maxStressTestConcurrency,
    boundedRequests
  );

  if (totalRequests > securityConfig.maxStressTestRequests || concurrency > securityConfig.maxStressTestConcurrency) {
    throw new ValidationError(
      `Stress test limits exceeded (maxRequests=${securityConfig.maxStressTestRequests}, maxConcurrency=${securityConfig.maxStressTestConcurrency})`
    );
  }

  const job = await StressTestJob.create({
    tenantId: tenant._id,
    functionId: fn._id,
    status: 'running',
    totalRequests: boundedRequests,
    concurrency: boundedConcurrency,
    createdBy: userId,
  });

  const state = { cancelled: false };
  activeJobs.set(String(job._id), state);

  // Run asynchronously in background
  (async () => {
    const startedMs = Date.now();
    const latencies = [];
    const memories = [];
    let completed = 0;
    let successCount = 0;
    let failureCount = 0;
    let nextIndex = 0;

    async function workerLoop() {
      while (!state.cancelled) {
        const idx = nextIndex++;
        if (idx >= boundedRequests) break;

        try {
          const res = await executeFunctionTest(tenant, fn._id, { request: payload });
          completed += 1;
          if (res.success) {
            successCount += 1;
            if (typeof res.metrics?.executionTimeMs === 'number') {
              latencies.push(res.metrics.executionTimeMs);
            }
            if (typeof res.metrics?.heapMemoryBytes === 'number') {
              memories.push(res.metrics.heapMemoryBytes);
            }
          } else {
            failureCount += 1;
          }
        } catch {
          completed += 1;
          failureCount += 1;
        }

        if (completed % 5 === 0 || completed === boundedRequests) {
          emitToTenant(tenant._id, 'stress-test:progress', {
            jobId: String(job._id),
            completedRequests: completed,
            totalRequests: boundedRequests,
            successCount,
            failureCount,
          });
        }
      }
    }

    try {
      await Promise.all(Array.from({ length: boundedConcurrency }, () => workerLoop()));
      const elapsedSec = Math.max(0.001, (Date.now() - startedMs) / 1000);
      const avgLatencyMs = latencies.length
        ? Number((latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2))
        : 0;
      const p95LatencyMs = Number(computeP95(latencies).toFixed(2));
      const requestsPerSecond = Number((completed / elapsedSec).toFixed(2));
      const avgMemoryBytes = memories.length
        ? Math.round(memories.reduce((a, b) => a + b, 0) / memories.length)
        : null;

      const finalStatus = state.cancelled ? 'cancelled' : 'completed';
      const updated = await StressTestJob.findByIdAndUpdate(
        job._id,
        {
          $set: {
            status: finalStatus,
            completedRequests: completed,
            successCount,
            failureCount,
            avgLatencyMs,
            p95LatencyMs,
            requestsPerSecond,
            avgMemoryBytes,
            finishedAt: new Date(),
          },
        },
        { new: true }
      ).lean();

      emitToTenant(tenant._id, 'stress-test:completed', updated);
    } finally {
      activeJobs.delete(String(job._id));
    }
  })();

  return job.toJSON();
}

export async function getStressTestJob(tenantId, jobId) {
  const job = await StressTestJob.findOne(scopeToTenant(tenantId, { _id: jobId })).lean();
  if (!job) {
    throw new NotFoundError('Stress test job not found');
  }
  return job;
}

export async function cancelStressTestJob(tenantId, jobId) {
  const job = await StressTestJob.findOne(scopeToTenant(tenantId, { _id: jobId }));
  if (!job) {
    throw new NotFoundError('Stress test job not found');
  }
  const state = activeJobs.get(String(job._id));
  if (state) {
    state.cancelled = true;
  }
  job.status = 'cancelled';
  job.finishedAt = new Date();
  await job.save();
  return job.toJSON();
}
