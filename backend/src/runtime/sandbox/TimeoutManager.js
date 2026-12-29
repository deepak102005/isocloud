import { runtimeConfig } from '../../config/runtime.config.js';

export function resolveExecutionTimeoutMs(requestedMs) {
  const maxAllowed = runtimeConfig.isolateTimeoutMs;
  if (typeof requestedMs !== 'number' || Number.isNaN(requestedMs)) {
    return maxAllowed;
  }
  return Math.max(20, Math.min(requestedMs, maxAllowed));
}

export function resolveRequestDeadlineMs(requestedMs) {
  const maxAllowed = runtimeConfig.requestDeadlineMs;
  if (typeof requestedMs !== 'number' || Number.isNaN(requestedMs)) {
    return maxAllowed;
  }
  return Math.max(100, Math.min(requestedMs, maxAllowed));
}
