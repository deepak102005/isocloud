import { workerSupervisor } from '../backend/src/runtime/index.js';

async function main() {
  const total = 20;
  const started = Date.now();
  const tasks = Array.from({ length: total }, (_, i) =>
    workerSupervisor.execute({
      tenantId: 'bench-concurrent',
      payload: {
        sourceCode: `export default function handler(req) { return { status: 200, body: { idx: req.body.i } }; }`,
        language: 'javascript',
        request: { body: { i } },
      },
    })
  );

  const results = await Promise.all(tasks);
  const elapsedMs = Date.now() - started;
  await workerSupervisor.shutdown();

  const succeeded = results.filter((r) => r.success).length;
  console.log(JSON.stringify({
    benchmark: 'concurrent-execution',
    total,
    succeeded,
    elapsedMs,
    requestsPerSecond: Number(((total / elapsedMs) * 1000).toFixed(2)),
  }, null, 2));
}

main();
