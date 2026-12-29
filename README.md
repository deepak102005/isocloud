# IsoCloud — Multi-Tenant Serverless Edge FaaS Runtime

IsoCloud is a serverless Function-as-a-Service (FaaS) platform inspired by Cloudflare Workers that enables developers to write, test, deploy, execute, and monitor JavaScript and TypeScript functions using V8 Isolates via `isolated-vm`.

> **Development Status**: IsoCloud is a development-stage platform. Public untrusted execution (`PUBLIC_EXECUTION_ENABLED=false`) and outbound fetch (`FETCH_BRIDGE_ENABLED=false`) are disabled by default until full OS-level isolation controls are configured and verified.

## Features

- **V8 Isolate Execution (`isolated-vm`)**: Independent V8 execution contexts with configurable memory budgets (default 64 MB) and synchronous execution timeouts (default 500 ms).
- **Restricted Worker Processes**: Functions execute inside child-process workers managed by `WorkerSupervisor` with a 2,000 ms parent wall-clock deadline, bounded execution queue, and allowlisted environment variables.
- **Multi-Tenant Isolation**: JWT authentication with HTTP-only cookies, session revocation (`tokenVersion`), and tenant-scoped MongoDB queries.
- **Integrated Developer IDE**: Monaco Editor with JavaScript/TypeScript support (compiled via `esbuild`), Postman-style Request Builder, Response Viewer, and Execution Console.
- **Immutable Deployments**: Version-controlled deployments (`/fn/:tenant/:slug`) with rollback and enable/disable controls.
- **Host Bridges**: Bounded `console`, tenant-scoped `kv`, AES-256-GCM encrypted `secrets`, and SSRF-protected `FetchBridge` (disabled by default).
- **Real-Time Telemetry**: Persisted `Invocation`, `Telemetry`, and `ExecutionLog` records streamed to tenant-scoped Socket.IO rooms.
- **Controlled Stress Testing**: Bounded internal load testing (max 100 requests, max concurrency 10) restricted to owned functions.

## Architecture

```mermaid
flowchart LR
  Client[React + Monaco Frontend] -->|REST / Socket.IO| API[Express API + Gateway]
  API -->|Auth & Tenant Scope| DB[(MongoDB)]
  API -->|Bounded Queue| Sup[WorkerSupervisor]
  Sup -->|IPC + 2000ms Deadline| Worker[RuntimeWorker Child Process]
  Worker -->|esbuild + 64MB / 500ms| IVM[V8 Isolate - isolated-vm]
```

## Database Relationships

```mermaid
erDiagram
  TENANT ||--o{ USER : has
  TENANT ||--o{ FUNCTION : owns
  FUNCTION ||--o{ FUNCTION_VERSION : versions
  FUNCTION ||--o{ DEPLOYMENT : deploys
  FUNCTION ||--o{ SECRET : binds
  TENANT ||--o{ KV_RECORD : stores
  FUNCTION ||--o{ INVOCATION : records
  FUNCTION ||--o{ EXECUTION_LOG : emits
```

## Folder Structure

```text
isocloud/
├── frontend/               # React + Vite + Tailwind + Monaco IDE
├── backend/                # Express API, Mongoose models, V8 Isolate runtime
├── benchmarks/             # Cold-start, warm-start, memory, concurrency benchmarks
├── docs/                   # Architecture, API, Threat Model, Deployment docs
├── scripts/                # setup-env.mjs, dev.mjs, seed.mjs
├── .github/workflows/      # GitHub Actions CI
├── docker-compose.yml
└── package.json
```

## Quick Start

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Generate local `.env` files with random secrets**:
   ```bash
   npm run setup:env
   ```
3. **Start MongoDB** (local or via Docker):
   ```bash
   docker compose up -d mongodb
   ```
4. **Seed demo functions (optional, dev-only)**:
   ```bash
   npm run seed
   ```
5. **Start backend and frontend**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

## Testing & Benchmarks

```bash
npm test                    # Run backend + frontend test suites
npm run build               # Build frontend production bundle
npm run bench:cold          # Run V8 cold-start benchmark
npm run bench:warm          # Run warm worker benchmark
npm run bench:memory        # Run isolate heap vs worker RSS benchmark
npm run bench:concurrent    # Run concurrent execution benchmark
```

See [docs/](docs/implementation-status.md) for detailed documentation, threat model, Windows WSL 2 setup, and benchmark results.
