# System Architecture

IsoCloud separates control-plane management from data-plane function execution:

1. **Frontend (`frontend/`)**: React + Vite SPA with Tailwind CSS, Monaco Editor, Recharts, and Socket.IO client.
2. **Control Plane (`backend/src/controllers`, `services`, `models`)**: Express.js REST APIs backed by MongoDB/Mongoose for auth, tenants, functions, deployments, KV, secrets, telemetry, and bounded stress testing.
3. **API Gateway (`backend/src/controllers/gateway.controller.js`)**: Resolves `/fn/:tenant/:slug`, verifies visibility/authorization, loads immutable `FunctionVersion`, and dispatches execution.
4. **Execution Data Plane (`backend/src/runtime/`)**:
   - `ScriptCompiler`: Compiles JS/TS via `esbuild` with an LRU compiled-code cache.
   - `ExecutionQueue`: Enforces `MAX_QUEUE_SIZE`, `MAX_CONCURRENT_EXECUTIONS`, and `maxPerTenantConcurrency`.
   - `WorkerManager` / `WorkerSupervisor`: Manages `RuntimeWorker` child processes and enforces `REQUEST_DEADLINE_MS`.
   - `IsolateEngine`: Creates a fresh `isolated-vm` Isolate and Context, injects copied request data and bounded callbacks, executes synchronously, collects heap/timing metrics, and disposes the context and isolate.
