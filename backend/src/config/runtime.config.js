function intEnv(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export const runtimeConfig = Object.freeze({
  isolateMemoryLimitMb: intEnv('ISOLATE_MEMORY_LIMIT_MB', 64, 8, 512),
  isolateTimeoutMs: intEnv('ISOLATE_TIMEOUT_MS', 500, 50, 10000),
  requestDeadlineMs: intEnv('REQUEST_DEADLINE_MS', 2000, 100, 30000),
  maxConcurrentExecutions: intEnv('MAX_CONCURRENT_EXECUTIONS', 10, 1, 100),
  maxIsolatePoolSize: intEnv('MAX_ISOLATE_POOL_SIZE', 10, 1, 50),
  maxQueueSize: intEnv('MAX_QUEUE_SIZE', 100, 1, 1000),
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
