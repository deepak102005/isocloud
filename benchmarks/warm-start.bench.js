import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { workerSupervisor } from '../backend/src/runtime/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES = 30;
const SOURCE = `export default function handler(req) { return { status: 200, body: { ok: true, n: req.body?.n ?? 1 } }; }`;

function percentile(sorted, p) {
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

async function main() {
  // Warm up one worker
  await workerSupervisor.execute({
    tenantId: 'bench-tenant',
    payload: { sourceCode: SOURCE, language: 'javascript', request: {} },
  });

  const execTimes = [];
  for (let i = 0; i < SAMPLES; i++) {
    const res = await workerSupervisor.execute({
      tenantId: 'bench-tenant',
      payload: { sourceCode: SOURCE, language: 'javascript', request: { body: { n: i } } },
    });
    if (res.success && typeof res.metrics?.executionTimeMs === 'number') {
      execTimes.push(res.metrics.executionTimeMs);
    }
  }

  await workerSupervisor.shutdown();
  execTimes.sort((a, b) => a - b);

  const report = {
    benchmark: 'warm-start',
    timestamp: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      platform: `${os.platform()} ${os.release()}`,
      arch: os.arch(),
    },
    samples: SAMPLES,
    executionTimeMs: {
      p50: percentile(execTimes, 50),
      p95: percentile(execTimes, 95),
      p99: percentile(execTimes, 99),
    },
  };

  const outDir = path.join(__dirname, 'results');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'warm-start.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main();
