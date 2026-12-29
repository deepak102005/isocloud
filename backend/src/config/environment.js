import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  SECRET_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'SECRET_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  ISOLATE_MEMORY_LIMIT_MB: z.coerce.number().int().min(8).max(512).default(64),
  ISOLATE_TIMEOUT_MS: z.coerce.number().int().min(50).max(10000).default(500),
  REQUEST_DEADLINE_MS: z.coerce.number().int().min(100).max(30000).default(2000),

  MAX_CONCURRENT_EXECUTIONS: z.coerce.number().int().min(1).max(100).default(10),
  MAX_ISOLATE_POOL_SIZE: z.coerce.number().int().min(1).max(50).default(10),
  MAX_QUEUE_SIZE: z.coerce.number().int().min(1).max(1000).default(100),

  MAX_STRESS_TEST_REQUESTS: z.coerce.number().int().min(1).max(1000).default(100),
  MAX_STRESS_TEST_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(10),

  REDIS_ENABLED: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  REDIS_URL: z.string().default('redis://localhost:6379'),

  PUBLIC_EXECUTION_ENABLED: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  FETCH_BRIDGE_ENABLED: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export function loadEnvironment(overrides = {}) {
  const merged = { ...process.env, ...overrides };
  const parsed = envSchema.safeParse(merged);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return Object.freeze(parsed.data);
}

export const env = loadEnvironment();
