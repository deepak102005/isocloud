# IsoCloud CI/CD Pipeline Architecture

IsoCloud uses a 4-stage GitHub Actions pipeline defined in `.github/workflows/ci.yml`:

```mermaid
flowchart LR
  Push[Push / PR to main] --> S1[Stage 1: Lint & Static Checks]
  S1 --> S2A[Stage 2a: Backend Tests]
  S1 --> S2B[Stage 2b: Frontend Tests & Vite Build]
  S2A --> S3[Stage 3: Docker Compose & Image Builds]
  S2B --> S3
  S3 -->|main push only| S4[Stage 4: CD Release Readiness]
```

## Stage Breakdown
1. **Stage 1 — Lint & Static Checks (`lint`)**:
   - Installs backend and frontend dependencies on Node.js 24 (`ubuntu-latest`) and runs ESLint across `backend/src`, `backend/tests`, and `frontend/src`.
2. **Stage 2a — Backend Tests (`backend-test`)**:
   - Runs Vitest for V8 isolate runtime tests (`isolated-vm` + `WorkerSupervisor`), AES-256-GCM / SSRF security tests, and Express + `mongodb-memory-server` API integration tests.
3. **Stage 2b — Frontend Tests & Production Build (`frontend-test-and-build`)**:
   - Runs Vitest + React Testing Library tests, builds the Vite production bundle (`frontend/dist`), and uploads it as a workflow artifact.
4. **Stage 3 — Docker Compose & Image Builds (`docker-verify`)**:
   - Validates `docker-compose.yml` syntax and builds both `./backend` and `./frontend` Docker images using Buildx with GitHub Actions layer caching.
5. **Stage 4 — CD Release Readiness (`cd-release-ready`)**:
   - Runs on `push` to `main` after all tests and Docker builds succeed, verifying the packaged release artifact.
