# Database Schema

IsoCloud uses MongoDB with Mongoose schemas:

- **Users**: `name`, `email` (unique), `passwordHash` (`select: false`), `tenantId`, `role`, `tokenVersion`.
- **Tenants**: `name`, `slug` (unique), `ownerId`, `status`, `resourceQuotas`.
- **Functions**: `tenantId`, `ownerId`, `name`, `slug` (unique per `tenantId`), `language`, `sourceCode`, `runtimeConfig`, `permissions`, `status`, `activeDeploymentId`.
- **FunctionVersions**: `tenantId`, `functionId`, `version` (unique per `functionId`), `sourceCode`, `compiledCode`, `checksum`, `createdBy`.
- **Deployments**: `tenantId`, `functionId`, `versionId`, `versionNumber`, `endpoint`, `visibility`, `status`, `deployedAt`.
- **Invocations**: `tenantId`, `functionId`, `deploymentId`, `executionId`, `status`, `executionTimeMs`, `initializationTimeMs`, `totalDurationMs`, `heapMemoryBytes`, `cpuTimeMs`, `coldStart`, `errorCode`, `timestamp`.
- **Telemetry**: MongoDB Time-Series collection (`timeField: timestamp`, `metaField: metadata`, 14-day retention).
- **ExecutionLogs**: `tenantId`, `functionId`, `executionId`, `level`, `message`, `status`, `timestamp` (14-day TTL).
- **KVRecords**: `tenantId`, `key` (unique per `tenantId`), `value`, `expiresAt` (TTL index).
- **Secrets**: `tenantId`, `functionId`, `name` (unique per function), `encryptedValue`, `initializationVector`, `authenticationTag`, `keyVersion` (`select: false`).
- **StressTestJobs**: `tenantId`, `functionId`, `status`, `totalRequests`, `concurrency`, `completedRequests`, `successCount`, `failureCount`, `avgLatencyMs`, `p95LatencyMs`, `requestsPerSecond`.
