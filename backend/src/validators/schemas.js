import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const createFunctionSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(48).optional(),
  description: z.string().max(500).optional(),
  language: z.enum(['javascript', 'typescript']).optional(),
  sourceCode: z.string().min(1).max(200000).optional(),
  runtimeConfig: z
    .object({
      memoryLimitMb: z.number().int().min(8).max(512).optional(),
      timeoutMs: z.number().int().min(20).max(10000).optional(),
    })
    .optional(),
  permissions: z
    .object({
      allowKv: z.boolean().optional(),
      allowSecrets: z.boolean().optional(),
      allowFetch: z.boolean().optional(),
      allowedDomains: z.array(z.string().trim().max(255)).max(20).optional(),
    })
    .optional(),
});

export const updateFunctionSchema = createFunctionSchema.partial();

export const testFunctionSchema = z.object({
  sourceCode: z.string().min(1).max(200000).optional(),
  language: z.enum(['javascript', 'typescript']).optional(),
  request: z
    .object({
      method: z.string().optional(),
      headers: z.record(z.string()).optional(),
      query: z.record(z.string()).optional(),
      body: z.any().optional(),
    })
    .optional(),
});

export const deployFunctionSchema = z.object({
  visibility: z.enum(['private', 'public']).optional(),
});

export const rollbackSchema = z.object({
  versionId: z.string().optional(),
});

export const deploymentStatusSchema = z.object({
  status: z.enum(['active', 'disabled']),
});

export const upsertKvSchema = z.object({
  value: z.any(),
  ttlSeconds: z.number().int().positive().nullable().optional(),
});

export const createSecretSchema = z.object({
  functionId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'Secret name must be alphanumeric/underscore'),
  value: z.string().min(1).max(8192),
});

export const updateSecretSchema = z.object({
  value: z.string().min(1).max(8192),
});

export const stressTestSchema = z.object({
  totalRequests: z.number().int().min(1).max(1000).default(20),
  concurrency: z.number().int().min(1).max(50).default(5),
  payload: z.record(z.any()).optional(),
});
