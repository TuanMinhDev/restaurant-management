import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  WEB_ORIGIN: z.url().default('http://localhost:3100'),
  DATABASE_URL: z.string().startsWith('mysql://'),
  TRUSTED_PROXIES: z.string().default('loopback'),
  CLOUDINARY_URL: z
    .string()
    .regex(/^cloudinary:\/\/[^:]+:[^@]+@[^/?]+$/, 'Phải có dạng cloudinary://API_KEY:API_SECRET@CLOUD_NAME')
    .or(z.literal(''))
    .default(''),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Cấu hình môi trường không hợp lệ:\n${z.prettifyError(result.error)}`);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === 'production';
