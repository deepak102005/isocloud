# Benchmark Results

All measurements below were executed on the local development machine (not extrapolated):

- **Environment**: Node.js `v26.5.0`, `win32 10.0.26300` (`x64`), 12 CPUs
- **Methodology**: Direct execution via `benchmarks/*.bench.js` using `isolated-vm@7.0.3` and `WorkerSupervisor`.

| Benchmark | Samples | Measured Result | Design Target |
| --- | --- | --- | --- |
| Cold-start (`isolateInitMs`) | 25 | P50: `0.815 ms`, P95: `1.167 ms`, P99: `1.306 ms` | `< 5 ms` |
| Cold-start (`totalDurationMs`) | 25 | P50: `1.844 ms`, P95: `2.531 ms`, P99: `35.134 ms` | — |
| Warm-start (`executionTimeMs`) | 30 | P50: `0.074 ms`, P95: `0.139 ms`, P99: `0.155 ms` | `< 1 ms` |
| Isolate Heap Memory | 1 | `782,368 bytes` (~0.75 MB) | `<= 64 MB` budget |
| Worker Process RSS Memory | 1 | `59,744,256 bytes` (~57.0 MB) | — |
| Concurrent Execution | 20 | `20/20` succeeded in `275 ms` (`72.73 req/s`) | — |

Raw JSON outputs are stored in `benchmarks/results/`. Docker container comparison was not executed in this run.
