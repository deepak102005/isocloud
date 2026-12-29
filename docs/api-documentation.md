# API Documentation

All API responses use a consistent JSON envelope:

Success:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Operation failed",
  "error": { "code": "ERROR_CODE" }
}
```

## Endpoints

### Authentication & Users
- `POST /api/auth/register` — Register developer + create tenant workspace
- `POST /api/auth/login` — Authenticate and set HTTP-only cookie + return JWT
- `POST /api/auth/logout` — Revoke active session (`tokenVersion` increment)
- `GET /api/auth/me` — Current user & tenant
- `GET /api/tenants/me` — Current tenant details & quotas
- `PATCH /api/users/me` — Update profile name
- `POST /api/users/me/change-password` — Change password and rotate token

### Functions & Execution
- `GET /api/functions` — List tenant functions (`?search=&status=`)
- `POST /api/functions` — Create function
- `GET /api/functions/:id` — Get function details
- `PUT /api/functions/:id` — Update function code/config/permissions
- `DELETE /api/functions/:id` — Delete function and deployments
- `POST /api/functions/:id/test` — Execute draft/editor code in V8 Isolate worker
- `POST /api/functions/:id/deploy` — Compile & deploy immutable version
- `GET /api/functions/:id/versions` — List immutable versions

### Deployments
- `GET /api/deployments` — List tenant deployments
- `POST /api/deployments/:id/rollback` — Rollback to previous version
- `PATCH /api/deployments/:id/status` — Enable/disable deployment

### Gateway
- `ALL /fn/:tenant/:slug` — Invoke deployed immutable function

### Telemetry, Logs, KV, Secrets & Stress Testing
- `GET /api/dashboard/summary?range=24h`
- `GET /api/telemetry` & `GET /api/telemetry/:id`
- `GET /api/logs` & `GET /api/logs/:id`
- `GET /api/kv`, `GET /api/kv/:key`, `PUT /api/kv/:key`, `DELETE /api/kv/:key`
- `GET /api/secrets`, `POST /api/secrets`, `PUT /api/secrets/:id`, `DELETE /api/secrets/:id`
- `POST /api/stress-test/:id`, `GET /api/stress-test/jobs/:jobId`, `POST /api/stress-test/jobs/:jobId/cancel`
- `GET /health`, `GET /ready`
