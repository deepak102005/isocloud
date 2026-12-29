import { describe, it, expect, afterAll } from 'vitest';
import {
  executeInIsolate,
  isRuntimeAvailable,
  workerSupervisor,
  ExecutionQueue,
  QueueFullError,
} from '../../src/runtime/index.js';

describe('V8 Isolate Runtime Engine', () => {
  afterAll(async () => {
    await workerSupervisor.shutdown();
  });

  it('reports isolated-vm availability', () => {
    const status = isRuntimeAvailable();
    expect(status.available).toBe(true);
  });

  it('executes valid JavaScript handler and captures bounded console logs', async () => {
    const res = await executeInIsolate({
      sourceCode: `
        export default function handler(request) {
          console.log("Hello", request.body?.name);
          return {
            status: 201,
            body: { greeting: "Hi " + request.body?.name }
          };
        }
      `,
      language: 'javascript',
      request: { method: 'POST', body: { name: 'IsoCloud' } },
    });

    expect(res.success).toBe(true);
    expect(res.response.status).toBe(201);
    expect(res.response.body).toEqual({ greeting: 'Hi IsoCloud' });
    expect(res.logs.length).toBe(1);
    expect(res.logs[0].message).toBe('Hello IsoCloud');
    expect(res.metrics.executionTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('executes TypeScript handlers compiled via esbuild', async () => {
    const res = await executeInIsolate({
      sourceCode: `
        interface Req { body?: { a: number; b: number } }
        export default function handler(request: Req) {
          const sum = (request.body?.a ?? 0) + (request.body?.b ?? 0);
          return { status: 200, body: { sum } };
        }
      `,
      language: 'typescript',
      request: { body: { a: 7, b: 5 } },
    });

    expect(res.success).toBe(true);
    expect(res.response.body).toEqual({ sum: 12 });
  });

  it('enforces synchronous execution timeout on infinite loops', async () => {
    const res = await executeInIsolate({
      sourceCode: `export default function handler() { while (true) {} }`,
      timeoutMs: 100,
    });

    expect(res.success).toBe(false);
    expect(res.error.code).toBe('EXECUTION_TIMEOUT');
  });

  it('blocks access to Node.js globals like process and require', async () => {
    const res = await executeInIsolate({
      sourceCode: `
        export default function handler() {
          return {
            hasProcess: typeof process !== 'undefined',
            hasRequire: typeof require !== 'undefined',
          };
        }
      `,
    });

    expect(res.success).toBe(true);
    expect(res.response.body).toEqual({ hasProcess: false, hasRequire: false });
  });

  it('handles compilation syntax errors cleanly', async () => {
    const res = await executeInIsolate({
      sourceCode: `export default function handler( { return 1; }`,
    });

    expect(res.success).toBe(false);
    expect(res.error.code).toBe('COMPILATION_ERROR');
  });

  it('executes inside isolated child-process worker via WorkerSupervisor', async () => {
    const res = await workerSupervisor.execute({
      tenantId: 'tenant-1',
      payload: {
        sourceCode: `export default function handler(req) { return { status: 200, body: { ok: true, x: req.query?.x } }; }`,
        language: 'javascript',
        request: { query: { x: '42' } },
      },
    });

    expect(res.executionId).toBeTruthy();
    expect(res.success).toBe(true);
    expect(res.response.body).toEqual({ ok: true, x: '42' });
  });

  it('enforces ExecutionQueue capacity limits', async () => {
    const queue = new ExecutionQueue({ maxQueueSize: 1, maxConcurrent: 1, maxPerTenant: 1 });
    let releaseFirst;
    const first = queue.enqueue(
      't1',
      () =>
        new Promise((resolve) => {
          releaseFirst = () => resolve('done');
        })
    );
    const second = queue.enqueue('t1', async () => 'second');
    await expect(queue.enqueue('t1', async () => 'third')).rejects.toBeInstanceOf(QueueFullError);
    releaseFirst();
    expect(await first).toBe('done');
    expect(await second).toBe('second');
  });
});
