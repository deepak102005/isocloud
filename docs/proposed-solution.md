# Proposed Solution

IsoCloud addresses these challenges by combining:

- **V8 Isolates (`isolated-vm`)**: Each invocation runs inside a fresh V8 Isolate with a 64 MB memory budget and 500 ms synchronous execution timeout.
- **Restricted Child-Process Workers**: `WorkerSupervisor` and `WorkerManager` dispatch executions to separate Node.js child processes with minimal allowlisted environment variables and a 2,000 ms parent wall-clock deadline (`SIGKILL` on expiration).
- **Bounded Queueing**: `ExecutionQueue` enforces global and per-tenant concurrency limits and bounded queue depth.
- **Multi-Tenant API & Immutable Deployments**: Express REST APIs and `/fn/:tenant/:slug` gateway execute immutable compiled `FunctionVersion` artifacts.
- **Controlled Host Bridges**: Bounded `console`, tenant-scoped `kv`, AES-256-GCM encrypted `secrets`, and SSRF-validated `FetchBridge` (disabled by default).
