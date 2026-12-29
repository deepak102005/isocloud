import { getIsolatedVm, createIsolate } from '../sandbox/SandboxFactory.js';
import { readIsolateHeapStats } from '../sandbox/MemoryLimiter.js';
import { resolveExecutionTimeoutMs } from '../sandbox/TimeoutManager.js';
import { ResourceMonitor } from '../sandbox/ResourceMonitor.js';
import { createExecutionContext, releaseContext } from './ContextManager.js';
import { compileFunctionSource, CompilationError } from './ScriptCompiler.js';
import { ConsoleBridge } from '../bridge/ConsoleBridge.js';

function sanitizeErrorMessage(err) {
  const msg = err?.message ? String(err.message) : 'Function execution failed';
  return msg.replace(/[A-Za-z]:\\[^\s:]+|\/[^\s:]+\/[^\s:]+/g, '[path]');
}

export class IsolateEngine {
  async execute({
    sourceCode,
    compiledCode: precompiledCode,
    language = 'javascript',
    request = {},
    memoryLimitMb,
    timeoutMs,
    kvBridge = null,
    secretsBridge = null,
    secretValues = [],
  }) {
    const monitor = new ResourceMonitor();
    const consoleBridge = new ConsoleBridge({ secretValues });
    const resolvedTimeoutMs = resolveExecutionTimeoutMs(timeoutMs);

    let compilationTimeMs = 0;
    let compiledCode = precompiledCode;
    let isolate = null;
    let context = null;
    let heapStats = null;
    let initTimeMs = 0;

    try {
      if (!compiledCode) {
        const compiled = await compileFunctionSource(sourceCode, language);
        compiledCode = compiled.compiledCode;
        compilationTimeMs = compiled.compilationTimeMs;
      }

      const ivm = getIsolatedVm();
      const created = createIsolate(memoryLimitMb);
      isolate = created.isolate;
      initTimeMs = created.initTimeMs;

      context = await createExecutionContext(isolate, {
        consoleBridge,
        kvBridge,
        secretsBridge,
      });

      const script = await isolate.compileScript(compiledCode);
      await script.run(context, { timeout: resolvedTimeoutMs });

      const requestCopy = new ivm.ExternalCopy(request).copyInto();
      await context.global.set('__isocloud_request__', requestCopy);

      const execStartNs = process.hrtime.bigint();
      const rawResult = await context.eval(
        `(() => {
          if (typeof globalThis.__isocloud_handler__ !== 'function') {
            throw new TypeError('Function must export a default handler function');
          }
          const res = globalThis.__isocloud_handler__(globalThis.__isocloud_request__);
          if (res && typeof res.then === 'function') {
            throw new TypeError('Async handlers are not supported in synchronous isolate mode');
          }
          return res === undefined ? null : res;
        })()`,
        { timeout: resolvedTimeoutMs, copy: true }
      );
      const executionTimeMs = Number((Number(process.hrtime.bigint() - execStartNs) / 1e6).toFixed(3));

      heapStats = readIsolateHeapStats(isolate);

      return {
        success: true,
        result: rawResult,
        logs: consoleBridge.getLogs(),
        metrics: {
          compilationTimeMs,
          initializationTimeMs: initTimeMs,
          executionTimeMs,
          totalDurationMs: monitor.elapsedMs(),
          cpuTimeMs: monitor.cpuTimeMs(),
          heapMemoryBytes: heapStats?.usedHeapBytes ?? null,
          workerMemoryBytes: monitor.workerMemoryBytes(),
          coldStart: true,
        },
      };
    } catch (err) {
      heapStats = readIsolateHeapStats(isolate);
      const message = sanitizeErrorMessage(err);
      const isTimeout =
        message.includes('Script execution timed out') ||
        err?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';
      const isMemoryLimit =
        message.includes('Isolate was disposed during execution') ||
        message.includes('memory limit');

      let errorCode = 'RUNTIME_ERROR';
      if (err instanceof CompilationError || err?.code === 'COMPILATION_ERROR') {
        errorCode = 'COMPILATION_ERROR';
      } else if (isTimeout) {
        errorCode = 'EXECUTION_TIMEOUT';
      } else if (isMemoryLimit) {
        errorCode = 'MEMORY_LIMIT_EXCEEDED';
      }

      return {
        success: false,
        error: {
          code: errorCode,
          message: isTimeout
            ? `Execution exceeded ${resolvedTimeoutMs} ms timeout`
            : isMemoryLimit
              ? 'Execution exceeded isolate memory limit'
              : message,
        },
        logs: consoleBridge.getLogs(),
        metrics: {
          compilationTimeMs,
          initializationTimeMs: initTimeMs,
          executionTimeMs: null,
          totalDurationMs: monitor.elapsedMs(),
          cpuTimeMs: monitor.cpuTimeMs(),
          heapMemoryBytes: heapStats?.usedHeapBytes ?? null,
          workerMemoryBytes: monitor.workerMemoryBytes(),
          coldStart: true,
        },
      };
    } finally {
      releaseContext(context);
      try {
        if (isolate && !isolate.isDisposed) {
          isolate.dispose();
        }
      } catch {
        // Ignore already disposed isolate
      }
    }
  }
}
