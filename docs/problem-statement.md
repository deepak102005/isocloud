# Problem Statement

Running untrusted user-submitted or AI-generated JavaScript on traditional Node.js backends introduces severe security and operational risks:

1. **Weak VM Sandboxing**: Node.js `vm` is not a security boundary against hostile code and shares the host V8 heap/process.
2. **Container Overhead**: Spawning a Docker container per invocation introduces high cold-start latency and memory overhead.
3. **Resource Exhaustion**: Infinite loops or unbounded allocations can hang or crash the API server.
4. **Tenant Isolation & SSRF**: Multi-tenant APIs must prevent cross-tenant data access and Server-Side Request Forgery against internal/cloud metadata endpoints.
5. **Developer Workflow**: Teams need an integrated IDE, versioned deployments, logs, and telemetry in one cohesive platform.
