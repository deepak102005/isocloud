import { runtimeConfig } from '../../config/runtime.config.js';

export function resolveMemoryLimitMb(requestedMb) {
  const maxAllowed = runtimeConfig.isolateMemoryLimitMb;
  if (typeof requestedMb !== 'number' || Number.isNaN(requestedMb)) {
    return maxAllowed;
  }
  return Math.max(8, Math.min(requestedMb, maxAllowed));
}

export function readIsolateHeapStats(isolate) {
  try {
    if (!isolate || isolate.isDisposed) {
      return null;
    }
    const stats = isolate.getHeapStatisticsSync();
    return {
      usedHeapBytes: stats.used_heap_size ?? null,
      totalHeapBytes: stats.total_heap_size ?? null,
      heapLimitBytes: stats.heap_size_limit ?? null,
    };
  } catch {
    return null;
  }
}
