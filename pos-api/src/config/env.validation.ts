import { z } from 'zod'

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  AUTH_SERVICE_URL: z.string().min(1, 'AUTH_SERVICE_URL is required'),
  AUTH_BYPASS: z.coerce.boolean().default(false),
})

export type EnvSchema = z.infer<typeof envSchema>
