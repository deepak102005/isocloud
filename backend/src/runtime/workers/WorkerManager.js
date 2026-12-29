import { fork } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runtimeConfig } from '../../config/runtime.config.js';
import { resolveRequestDeadlineMs } from '../sandbox/TimeoutManager.js';
import { logger } from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKER_SCRIPT = path.join(__dirname, 'RuntimeWorker.js');

function buildRestrictedWorkerEnv() {
  const allowed = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    ISOLATE_MEMORY_LIMIT_MB: String(runtimeConfig.isolateMemoryLimitMb),
    ISOLATE_TIMEOUT_MS: String(runtimeConfig.isolateTimeoutMs),
  };
  if (process.env.PATH) allowed.PATH = process.env.PATH;
  if (process.env.SystemRoot) allowed.SystemRoot = process.env.SystemRoot;
  return allowed;
}

export class WorkerManager {
  constructor({ maxPoolSize = runtimeConfig.maxIsolatePoolSize } = {}) {
    this.maxPoolSize = maxPoolSize;
    this.workers = [];
    this.shuttingDown = false;
  }

  _spawnWorker() {
    const startNs = process.hrtime.bigint();
    const child = fork(WORKER_SCRIPT, [], {
      execArgv: [],
      env: buildRestrictedWorkerEnv(),
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      serialization: 'json',
    });

    let stderrBuffer = '';
    const record = {
      child,
      pid: child.pid,
      busy: false,
      ready: false,
      executions: 0,
      lastUsedAt: Date.now(),
      startupTimeMs: 0,
      currentExecution: null,
    };

    child.stdout?.on('data', (chunk) => {
      logger.debug({ workerPid: record.pid, out: chunk.toString().trim() }, 'Worker stdout');
    });

    child.stderr?.on('data', (chunk) => {
      const text = chunk.toString();
      if (stderrBuffer.length < 2048) {
        stderrBuffer += text;
      }
      logger.warn({ workerPid: record.pid, err: text.trim() }, 'Worker stderr');
    });

    const readyPromise = new Promise((resolve, reject) => {
      const onMessage = (msg) => {
        if (msg?.type === 'ready') {
          record.ready = true;
          record.startupTimeMs = Number((Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(3));
          child.off('message', onMessage);
          resolve(record);
        }
      };
      child.on('message', onMessage);
      child.once('error', reject);
      child.once('exit', (code) => {
        if (!record.ready) {
          const details = stderrBuffer.trim();
          reject(new Error(`Worker exited before ready (code ${code})${details ? `: ${details}` : ''}`));
        }
      });
    });

    child.on('exit', (code, signal) => {
      const idx = this.workers.indexOf(record);
      if (idx !== -1) this.workers.splice(idx, 1);

      if (record.currentExecution) {
        const { reject, timer } = record.currentExecution;
        clearTimeout(timer);
        record.currentExecution = null;
        reject(new Error(`Runtime worker crashed or exited (code=${code}, signal=${signal})`));
      }
    });

    this.workers.push(record);
    return { record, readyPromise };
  }

  async _acquireWorker() {
    const idle = this.workers.find((w) => !w.busy && w.ready && w.child.connected);
    if (idle) {
      idle.busy = true;
      idle.lastUsedAt = Date.now();
      return { record: idle, warmWorker: true };
    }

    if (this.workers.length < this.maxPoolSize) {
      const { record, readyPromise } = this._spawnWorker();
      record.busy = true;
      await readyPromise;
      return { record, warmWorker: false };
    }

    // Wait briefly for an existing worker if pool is saturated
    return new Promise((resolve, reject) => {
      const interval = setInterval(async () => {
        if (this.shuttingDown) {
          clearInterval(interval);
          reject(new Error('Runtime shutting down'));
          return;
        }
        const free = this.workers.find((w) => !w.busy && w.ready && w.child.connected);
        if (free) {
          clearInterval(interval);
          free.busy = true;
          free.lastUsedAt = Date.now();
          resolve({ record: free, warmWorker: true });
        }
      }, 10);
    });
  }

  async runExecution(executionId, payload, { deadlineMs } = {}) {
    if (this.shuttingDown) {
      throw new Error('Runtime worker pool is shutting down');
    }

    const { record, warmWorker } = await this._acquireWorker();
    const resolvedDeadlineMs = resolveRequestDeadlineMs(deadlineMs);

    return new Promise((resolve, reject) => {
      const cleanupHandlers = () => {
        record.child.off('message', onMessage);
      };

      const timer = setTimeout(() => {
        cleanupHandlers();
        record.currentExecution = null;
        try {
          record.child.kill('SIGKILL');
        } catch {
          // Ignore kill errors
        }
        resolve({
          success: false,
          error: {
            code: 'EXECUTION_DEADLINE_EXCEEDED',
            message: `Worker exceeded parent wall-clock deadline of ${resolvedDeadlineMs} ms and was terminated`,
          },
          logs: [],
          metrics: {
            workerStartupTimeMs: warmWorker ? 0 : record.startupTimeMs,
            warmWorker,
            totalDurationMs: resolvedDeadlineMs,
          },
          kvMutations: [],
        });
      }, resolvedDeadlineMs);

      const onMessage = (msg) => {
        if (msg?.executionId !== executionId) return;
        clearTimeout(timer);
        cleanupHandlers();
        record.currentExecution = null;
        record.busy = false;
        record.executions += 1;
        record.lastUsedAt = Date.now();

        if (record.executions >= runtimeConfig.workerMaxExecutionsBeforeRecycle) {
          try {
            record.child.kill('SIGTERM');
          } catch {
            // Ignore recycle error
          }
        }

        if (msg.type === 'result') {
          const metrics = {
            ...(msg.result.metrics || {}),
            workerStartupTimeMs: warmWorker ? 0 : record.startupTimeMs,
            warmWorker,
          };
          resolve({ ...msg.result, metrics });
        } else {
          resolve({
            success: false,
            error: msg.error || { code: 'WORKER_ERROR', message: 'Unknown worker error' },
            logs: [],
            metrics: { workerStartupTimeMs: warmWorker ? 0 : record.startupTimeMs, warmWorker },
            kvMutations: [],
          });
        }
      };

      record.currentExecution = { reject, timer };
      record.child.on('message', onMessage);
      record.child.send({ type: 'execute', executionId, payload });
    });
  }

  cleanupIdleWorkers(maxIdleMs = runtimeConfig.workerIdleTtlMs) {
    const now = Date.now();
    for (const worker of [...this.workers]) {
      if (!worker.busy && now - worker.lastUsedAt > maxIdleMs) {
        try {
          worker.child.kill('SIGTERM');
        } catch {
          // Ignore
        }
      }
    }
  }

  getStats() {
    return {
      totalWorkers: this.workers.length,
      busyWorkers: this.workers.filter((w) => w.busy).length,
      idleWorkers: this.workers.filter((w) => !w.busy && w.ready).length,
      maxPoolSize: this.maxPoolSize,
    };
  }

  async shutdown() {
    this.shuttingDown = true;
    for (const worker of [...this.workers]) {
      try {
        worker.child.kill('SIGTERM');
      } catch {
        // Ignore
      }
    }
    this.workers = [];
  }
}
