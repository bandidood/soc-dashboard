import { z } from 'zod';

const stringToNumber = (defaultValue: string) =>
  z.string()
    .default(defaultValue)
    .transform((val) => parseInt(val, 10));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: stringToNumber('3000'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  RATE_LIMIT_WINDOW_MS: stringToNumber('60000'),
  RATE_LIMIT_MAX_REQUESTS: stringToNumber('100')
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(): Env {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    console.error('❌ Invalid environment variables:', error);
    process.exit(1);
  }
}
