import { env } from './environment.js';

export const runtimeConfig = Object.freeze({
  isolateMemoryLimitMb: env.ISOLATE_MEMORY_LIMIT_MB,
  isolateTimeoutMs: env.ISOLATE_TIMEOUT_MS,
  requestDeadlineMs: env.REQUEST_DEADLINE_MS,
  maxConcurrentExecutions: env.MAX_CONCURRENT_EXECUTIONS,
  maxIsolatePoolSize: env.MAX_ISOLATE_POOL_SIZE,
  maxQueueSize: env.MAX_QUEUE_SIZE,
  maxPerTenantConcurrency: 5,
  maxLogEntries: 50,
  maxLogMessageBytes: 2048,
  maxTotalLogBytes: 16384,
  maxRequestBodyBytes: 262144, // 256 KB
  maxResponseBodyBytes: 524288, // 512 KB
  maxCompiledCodeBytes: 1048576, // 1 MB
  workerIdleTtlMs: 60000,
  workerMaxExecutionsBeforeRecycle: 200,
  compiledCacheSize: 100,
});
