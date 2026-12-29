import { z } from 'zod';
import { executeInIsolate } from '../engine/FunctionExecutor.js';

const ipcRequestSchema = z.object({
  type: z.literal('execute'),
  executionId: z.string().min(1),
  payload: z.object({
    sourceCode: z.string().optional(),
    compiledCode: z.string().optional(),
    language: z.enum(['javascript', 'typescript']).default('javascript'),
    request: z.record(z.any()).default({}),
    memoryLimitMb: z.number().optional(),
    timeoutMs: z.number().optional(),
    kvSnapshot: z.record(z.any()).optional(),
    secretsSnapshot: z.record(z.string()).optional(),
  }),
});

function buildSnapshotKvBridge(kvSnapshot) {
  if (!kvSnapshot) return null;
  const store = new Map(Object.entries(kvSnapshot));
  const mutations = [];
  return {
    bridge: {
      get(key) {
        if (typeof key !== 'string' || !key) return null;
        return store.has(key) ? store.get(key) : null;
      },
      set(key, value) {
        if (typeof key !== 'string' || !key) throw new Error('Invalid KV key');
        store.set(key, value);
        mutations.push({ op: 'set', key, value });
        return true;
      },
      delete(key) {
        if (typeof key !== 'string' || !key) throw new Error('Invalid KV key');
        const existed = store.delete(key);
        mutations.push({ op: 'delete', key });
        return existed;
      },
    },
    getMutations: () => mutations,
  };
}

function buildSnapshotSecretsBridge(secretsSnapshot) {
  if (!secretsSnapshot) return { bridge: null, secretValues: [] };
  const map = new Map(Object.entries(secretsSnapshot));
  return {
    bridge: {
      get(name) {
        if (typeof name !== 'string' || !name) return null;
        return map.has(name) ? map.get(name) : null;
      },
    },
    secretValues: Array.from(map.values()),
  };
}

process.on('message', async (rawMessage) => {
  if (rawMessage?.type === 'ping') {
    process.send?.({ type: 'pong', pid: process.pid });
    return;
  }

  const parsed = ipcRequestSchema.safeParse(rawMessage);
  if (!parsed.success) {
    process.send?.({
      type: 'error',
      executionId: rawMessage?.executionId ?? 'unknown',
      error: {
        code: 'INVALID_IPC_MESSAGE',
        message: 'Worker received invalid execution payload',
      },
    });
    return;
  }

  const { executionId, payload } = parsed.data;
  const kv = buildSnapshotKvBridge(payload.kvSnapshot);
  const secrets = buildSnapshotSecretsBridge(payload.secretsSnapshot);

  try {
    const result = await executeInIsolate({
      sourceCode: payload.sourceCode,
      compiledCode: payload.compiledCode,
      language: payload.language,
      request: payload.request,
      memoryLimitMb: payload.memoryLimitMb,
      timeoutMs: payload.timeoutMs,
      kvBridge: kv?.bridge ?? null,
      secretsBridge: secrets.bridge,
      secretValues: secrets.secretValues,
    });

    process.send?.({
      type: 'result',
      executionId,
      result: {
        ...result,
        kvMutations: kv ? kv.getMutations() : [],
      },
    });
  } catch (err) {
    process.send?.({
      type: 'result',
      executionId,
      result: {
        success: false,
        error: {
          code: 'WORKER_EXECUTION_ERROR',
          message: err?.message || 'Worker execution failed',
        },
        logs: [],
        metrics: {},
        kvMutations: [],
      },
    });
  }
});

process.send?.({ type: 'ready', pid: process.pid });
