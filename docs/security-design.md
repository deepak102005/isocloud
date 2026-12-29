# Security Design

- **Authentication**: `bcrypt` password hashing (12 rounds), JWT with `tokenVersion` revocation, HTTP-only `SameSite=Lax` cookies.
- **Tenant Isolation**: Tenant identity is derived strictly from the verified JWT/user record (`req.tenantId`), never from request bodies or query parameters.
- **V8 Isolate Sandbox**: `isolated-vm` with 64 MB memory budget and 500 ms synchronous timeout; no Node.js `process`, `require`, `fs`, `child_process`, or raw sockets exposed.
- **Child-Process Worker Boundary**: `WorkerManager` spawns `RuntimeWorker` with allowlisted env vars (no `MONGODB_URI`, `JWT_SECRET`, or `SECRET_ENCRYPTION_KEY`) and kills hung workers at `REQUEST_DEADLINE_MS` (2,000 ms).
- **Secret Encryption**: AES-256-GCM with random 12-byte IVs and authentication tags; plaintext secrets are never returned by management APIs.
- **SSRF Protection**: `SSRFProtection.js` blocks private IPv4/IPv6 ranges, loopback, link-local, and cloud metadata (`169.254.169.254`), enforces HTTPS-only, and validates DNS resolution. `FetchBridge` is disabled by default (`FETCH_BRIDGE_ENABLED=false`).
- **Rate Limiting & Headers**: Helmet security headers, strict CORS, `express-rate-limit` on auth, API, and gateway routes, and 256 KB request body limits.
