import crypto from 'node:crypto';
import { ExecutionQueue } from './ExecutionQueue.js';
import { WorkerManager } from './WorkerManager.js';

class WorkerSupervisor {
  constructor() {
    this.queue = new ExecutionQueue();
    this.manager = new WorkerManager();
    this.cleanupTimer = setInterval(() => {
      this.manager.cleanupIdleWorkers();
    }, 30000);
    this.cleanupTimer.unref?.();
  }

  async execute({ tenantId, payload, deadlineMs }) {
    const executionId = crypto.randomUUID();
    return this.queue.enqueue(tenantId, async ({ queueWaitMs }) => {
      const outcome = await this.manager.runExecution(executionId, payload, { deadlineMs });
      return {
        executionId,
        ...outcome,
        metrics: {
          ...(outcome.metrics || {}),
          queueWaitMs,
        },
      };
    });
  }

  getStatus() {
    return {
      queue: this.queue.getStats(),
      pool: this.manager.getStats(),
    };
  }

  async shutdown() {
    clearInterval(this.cleanupTimer);
    await this.manager.shutdown();
  }
}

export const workerSupervisor = new WorkerSupervisor();
