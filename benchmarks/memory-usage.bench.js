import { executeInIsolate } from '../backend/src/runtime/index.js';

async function main() {
  const res = await executeInIsolate({
    sourceCode: `export default function handler() { const arr = Array.from({ length: 10000 }, (_, i) => i); return { status: 200, body: { len: arr.length } }; }`,
    language: 'javascript',
  });
  console.log(JSON.stringify({
    benchmark: 'memory-usage',
    success: res.success,
    heapMemoryBytes: res.metrics.heapMemoryBytes,
    workerMemoryBytes: res.metrics.workerMemoryBytes,
  }, null, 2));
}

main();
