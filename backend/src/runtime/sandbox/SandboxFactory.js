import { createRequire } from 'node:module';
import { resolveMemoryLimitMb } from './MemoryLimiter.js';

const require = createRequire(import.meta.url);

let ivmModule = null;
let ivmLoadError = null;

export function getIsolatedVm() {
  if (ivmModule) return ivmModule;
  if (ivmLoadError) {
    const err = new Error(`V8 isolate runtime unavailable: ${ivmLoadError.message}`);
    err.code = 'RUNTIME_UNAVAILABLE';
    throw err;
  }

  try {
    ivmModule = require('isolated-vm');
    return ivmModule;
  } catch (err) {
    ivmLoadError = err;
    const wrapped = new Error(`V8 isolate runtime unavailable: ${err.message}`);
    wrapped.code = 'RUNTIME_UNAVAILABLE';
    throw wrapped;
  }
}

export function isRuntimeAvailable() {
  try {
    getIsolatedVm();
    return { available: true, error: null };
  } catch (err) {
    return { available: false, error: err.message };
  }
}

export function createIsolate(memoryLimitMb) {
  const ivm = getIsolatedVm();
  const resolvedMb = resolveMemoryLimitMb(memoryLimitMb);
  const startNs = process.hrtime.bigint();
  const isolate = new ivm.Isolate({ memoryLimit: resolvedMb });
  const initTimeMs = Number((Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(3));
  return { isolate, memoryLimitMb: resolvedMb, initTimeMs };
}
