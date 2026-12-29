# Threat Model & Known Limitations

## Threats Addressed
- **Arbitrary Host Code Execution**: Mitigated by executing user code inside `isolated-vm` V8 Isolates in separate child processes, without exposing Node.js APIs.
- **Infinite Loops / CPU DoS**: Mitigated by 500 ms synchronous V8 timeout + 2,000 ms parent `SIGKILL` deadline + bounded `ExecutionQueue`.
- **Cross-Tenant Data Access**: Mitigated by deriving `tenantId` from verified JWTs and scoping all MongoDB queries and Socket.IO rooms to `tenant:<tenantId>`.
- **SSRF**: Mitigated by `SSRFProtection` IP/DNS validation and keeping `FETCH_BRIDGE_ENABLED=false` by default.
- **Secret Exposure**: Mitigated by AES-256-GCM encryption at rest, Pino log redaction, and `ConsoleBridge` secret scrubbing.

## Known Limitations & Incomplete Production Controls
1. **OS-Level Sandboxing**: On Windows local development, child processes run under the developer's OS user without Linux namespaces, seccomp-bpf, or cgroups. Public untrusted execution (`PUBLIC_EXECUTION_ENABLED`) must remain `false` until Linux container/seccomp/cgroup isolation is verified.
2. **Synchronous Execution Model**: Only synchronous isolate handlers are supported; async `fetch` inside the isolate is not enabled until async cancellation protocols are added.
3. **Single-Region Deployment**: IsoCloud currently runs as a single-node/Compose deployment; multi-region edge routing is a future enhancement.
4. **Secret Disclosure by Permitted Functions**: A function explicitly granted access to a secret can intentionally return that secret in its HTTP response.
