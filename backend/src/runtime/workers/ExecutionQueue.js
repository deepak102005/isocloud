import { runtimeConfig } from '../../config/runtime.config.js';

export class QueueFullError extends Error {
  constructor(message = 'Execution queue is full') {
    super(message);
    this.name = 'QueueFullError';
    this.code = 'QUEUE_FULL';
    this.statusCode = 429;
  }
}

export class ExecutionQueue {
  constructor({
    maxQueueSize = runtimeConfig.maxQueueSize,
    maxConcurrent = runtimeConfig.maxConcurrentExecutions,
    maxPerTenant = runtimeConfig.maxPerTenantConcurrency,
  } = {}) {
    this.maxQueueSize = maxQueueSize;
    this.maxConcurrent = maxConcurrent;
    this.maxPerTenant = maxPerTenant;
    this.pending = [];
    this.activeGlobal = 0;
    this.activeByTenant = new Map();
  }

  enqueue(tenantId, taskFn) {
    if (this.pending.length >= this.maxQueueSize) {
      return Promise.reject(new QueueFullError());
    }

    return new Promise((resolve, reject) => {
      this.pending.push({
        tenantId: String(tenantId),
        taskFn,
        resolve,
        reject,
        enqueuedAtNs: process.hrtime.bigint(),
      });
      this._drain();
    });
  }

  _drain() {
    if (this.activeGlobal >= this.maxConcurrent || this.pending.length === 0) {
      return;
    }

    const idx = this.pending.findIndex((item) => {
      const tenantActive = this.activeByTenant.get(item.tenantId) ?? 0;
      return tenantActive < this.maxPerTenant;
    });

    if (idx === -1) return;

    const item = this.pending.splice(idx, 1)[0];
    const queueWaitMs = Number((Number(process.hrtime.bigint() - item.enqueuedAtNs) / 1e6).toFixed(3));

    this.activeGlobal += 1;
    this.activeByTenant.set(item.tenantId, (this.activeByTenant.get(item.tenantId) ?? 0) + 1);

    Promise.resolve()
      .then(() => item.taskFn({ queueWaitMs }))
      .then(item.resolve, item.reject)
      .finally(() => {
        this.activeGlobal -= 1;
        const nextCount = (this.activeByTenant.get(item.tenantId) ?? 1) - 1;
        if (nextCount <= 0) {
          this.activeByTenant.delete(item.tenantId);
        } else {
          this.activeByTenant.set(item.tenantId, nextCount);
        }
        this._drain();
      });

    if (this.activeGlobal < this.maxConcurrent && this.pending.length > 0) {
      this._drain();
    }
  }

  getStats() {
    return {
      queued: this.pending.length,
      activeGlobal: this.activeGlobal,
      maxQueueSize: this.maxQueueSize,
      maxConcurrent: this.maxConcurrent,
    };
  }
}
