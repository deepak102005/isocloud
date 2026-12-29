import crypto from 'node:crypto';
import * as esbuild from 'esbuild';
import { runtimeConfig } from '../../config/runtime.config.js';
import { LRUCache } from '../pool/LRUCache.js';

const compiledCache = new LRUCache(runtimeConfig.compiledCacheSize);

export class CompilationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'CompilationError';
    this.code = 'COMPILATION_ERROR';
    this.details = details;
  }
}

export function computeChecksum(sourceCode, language = 'javascript') {
  return crypto.createHash('sha256').update(`${language}:${sourceCode}`).digest('hex');
}

/**
 * Compiles user-submitted JavaScript or TypeScript into a self-contained IIFE
 * that assigns the default export to `globalThis.__isocloud_handler__`.
 */
export async function compileFunctionSource(sourceCode, language = 'javascript') {
  if (typeof sourceCode !== 'string' || sourceCode.trim().length === 0) {
    throw new CompilationError('Function source code cannot be empty');
  }

  const checksum = computeChecksum(sourceCode, language);
  const cached = compiledCache.get(checksum);
  if (cached) {
    return { ...cached, cacheHit: true };
  }

  const loader = language === 'typescript' ? 'ts' : 'js';
  const startNs = process.hrtime.bigint();

  let result;
  try {
    result = await esbuild.transform(sourceCode, {
      loader,
      format: 'iife',
      globalName: '__isocloud_exports__',
      target: 'es2022',
      platform: 'neutral',
      minify: false,
      sourcemap: false,
      legalComments: 'none',
    });
  } catch (err) {
    const errors = Array.isArray(err.errors)
      ? err.errors.map((e) => ({
          text: e.text,
          line: e.location?.line ?? null,
          column: e.location?.column ?? null,
        }))
      : [{ text: err.message, line: null, column: null }];
    throw new CompilationError(errors[0]?.text || 'Syntax or compilation error', errors);
  }

  const compiledCode = `${result.code}\nglobalThis.__isocloud_handler__ = (typeof __isocloud_exports__ === 'function' ? __isocloud_exports__ : (__isocloud_exports__ && __isocloud_exports__.default));`;

  if (Buffer.byteLength(compiledCode, 'utf8') > runtimeConfig.maxCompiledCodeBytes) {
    throw new CompilationError('Compiled code exceeds maximum allowed size');
  }

  const compilationTimeMs = Number(process.hrtime.bigint() - startNs) / 1e6;
  const artifact = {
    compiledCode,
    checksum,
    compilationTimeMs: Number(compilationTimeMs.toFixed(3)),
  };

  compiledCache.set(checksum, artifact);
  return { ...artifact, cacheHit: false };
}

export function clearCompiledCache() {
  compiledCache.clear();
}
