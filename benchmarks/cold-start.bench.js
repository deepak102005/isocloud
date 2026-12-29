import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeInIsolate } from '../backend/src/runtime/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES = 25;
const SOURCE = `export default function handler(req) { return { status: 200, body: { ok: true, n: req.body?.n ?? 1 } }; }`;

function percentile(sorted, p) {
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

async function main() {
  const initTimes = [];
  const totalTimes = [];

  for (let i = 0; i < SAMPLES; i++) {
    const res = await executeInIsolate({
      sourceCode: SOURCE,
      language: 'javascript',
      request: { body: { n: i } },
    });
    if (res.success) {
      initTimes.push(res.metrics.initializationTimeMs);
      totalTimes.push(res.metrics.totalDurationMs);
    }
  }

  initTimes.sort((a, b) => a - b);
  totalTimes.sort((a, b) => a - b);

  const report = {
    benchmark: 'cold-start',
    timestamp: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      platform: `${os.platform()} ${os.release()}`,
      arch: os.arch(),
      cpus: os.cpus().length,
    },
    samples: SAMPLES,
    isolateInitMs: {
      p50: percentile(initTimes, 50),
      p95: percentile(initTimes, 95),
      p99: percentile(initTimes, 99),
    },
    totalDurationMs: {
      p50: percentile(totalTimes, 50),
      p95: percentile(totalTimes, 95),
      p99: percentile(totalTimes, 99),
    },
  };

  const outDir = path.join(__dirname, 'results');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'cold-start.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main();
