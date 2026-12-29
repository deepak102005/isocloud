import { IsolateEngine } from './IsolateEngine.js';
import { runtimeConfig } from '../../config/runtime.config.js';

const engine = new IsolateEngine();

export function normalizeFunctionResponse(rawResult) {
  if (rawResult === null || rawResult === undefined) {
    return { status: 200, headers: {}, body: null };
  }

  if (typeof rawResult === 'object' && !Array.isArray(rawResult) && ('status' in rawResult || 'body' in rawResult)) {
    const status =
      typeof rawResult.status === 'number' && rawResult.status >= 100 && rawResult.status <= 599
        ? Math.trunc(rawResult.status)
        : 200;
    const headers =
      rawResult.headers && typeof rawResult.headers === 'object' && !Array.isArray(rawResult.headers)
        ? Object.fromEntries(
            Object.entries(rawResult.headers).map(([k, v]) => [String(k).toLowerCase(), String(v)])
          )
        : {};
    const body = rawResult.body !== undefined ? rawResult.body : null;
    return { status, headers, body };
  }

  return { status: 200, headers: {}, body: rawResult };
}

export async function executeInIsolate(payload) {
  const execResult = await engine.execute(payload);

  if (!execResult.success) {
    return execResult;
  }

  const normalized = normalizeFunctionResponse(execResult.result);
  const serializedSize = Buffer.byteLength(JSON.stringify(normalized.body ?? null), 'utf8');
  if (serializedSize > runtimeConfig.maxResponseBodyBytes) {
    return {
      success: false,
      error: {
        code: 'RESPONSE_TOO_LARGE',
        message: `Response body exceeds ${runtimeConfig.maxResponseBodyBytes} bytes limit`,
      },
      logs: execResult.logs,
      metrics: execResult.metrics,
    };
  }

  return {
    ...execResult,
    response: normalized,
  };
}
