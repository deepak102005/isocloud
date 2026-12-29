import { getIsolatedVm } from '../sandbox/SandboxFactory.js';

/**
 * Sets up a clean V8 execution context with only explicitly allowed globals
 * and copied host-bridge callbacks. Never exposes Node.js or ivm references.
 */
export async function createExecutionContext(isolate, { consoleBridge, kvBridge, secretsBridge } = {}) {
  const ivm = getIsolatedVm();
  const context = await isolate.createContext();
  const jail = context.global;

  await jail.set('global', jail.derefInto());

  if (consoleBridge) {
    const logFn = (level) =>
      new ivm.Callback((...args) => {
        consoleBridge.record(level, args);
      });

    await jail.set('__isocloud_log_info', logFn('INFO'));
    await jail.set('__isocloud_log_debug', logFn('DEBUG'));
    await jail.set('__isocloud_log_warn', logFn('WARN'));
    await jail.set('__isocloud_log_error', logFn('ERROR'));

    await context.eval(`
      globalThis.console = Object.freeze({
        log: (...args) => __isocloud_log_info(...args),
        info: (...args) => __isocloud_log_info(...args),
        debug: (...args) => __isocloud_log_debug(...args),
        warn: (...args) => __isocloud_log_warn(...args),
        error: (...args) => __isocloud_log_error(...args),
      });
    `);
  }

  if (kvBridge) {
    await jail.set(
      '__isocloud_kv_get',
      new ivm.Callback((key) => kvBridge.get(key), { sync: true })
    );
    await jail.set(
      '__isocloud_kv_set',
      new ivm.Callback((key, value, ttlSeconds) => kvBridge.set(key, value, ttlSeconds), { sync: true })
    );
    await jail.set(
      '__isocloud_kv_delete',
      new ivm.Callback((key) => kvBridge.delete(key), { sync: true })
    );
    await context.eval(`
      globalThis.kv = Object.freeze({
        get: (key) => __isocloud_kv_get(key),
        set: (key, value, ttlSeconds) => __isocloud_kv_set(key, value, ttlSeconds),
        delete: (key) => __isocloud_kv_delete(key),
      });
    `);
  }

  if (secretsBridge) {
    await jail.set(
      '__isocloud_secret_get',
      new ivm.Callback((name) => secretsBridge.get(name), { sync: true })
    );
    await context.eval(`
      globalThis.secrets = Object.freeze({
        get: (name) => __isocloud_secret_get(name),
      });
    `);
  }

  return context;
}

export function releaseContext(context) {
  try {
    if (context) {
      context.release();
    }
  } catch {
    // Ignore disposal errors if isolate already disposed
  }
}
