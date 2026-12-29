import { env } from './environment.js';

export const securityConfig = Object.freeze({
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  secretEncryptionKeyHex: env.SECRET_ENCRYPTION_KEY,
  frontendUrl: env.FRONTEND_URL,
  publicExecutionEnabled: env.PUBLIC_EXECUTION_ENABLED,
  fetchBridgeEnabled: env.FETCH_BRIDGE_ENABLED,
  bcryptRounds: 12,
  cookieName: 'isocloud_token',
  csrfHeaderName: 'x-csrf-token',
  maxStressTestRequests: env.MAX_STRESS_TEST_REQUESTS,
  maxStressTestConcurrency: env.MAX_STRESS_TEST_CONCURRENCY,
  authRateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 30,
  },
  apiRateLimit: {
    windowMs: 60 * 1000,
    max: 300,
  },
  gatewayRateLimit: {
    windowMs: 60 * 1000,
    max: 120,
  },
  fetchBridge: {
    timeoutMs: 3000,
    maxResponseBytes: 262144, // 256 KB
    maxRequestsPerInvocation: 3,
    maxRedirects: 2,
    httpsOnly: true,
  },
});
