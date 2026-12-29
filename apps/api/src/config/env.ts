import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().default(4000),
  WEB_ORIGIN: z.url(),
  DATABASE_URL: z.string().startsWith('mysql://'),
  TRUSTED_PROXIES: z.string().default('loopback'),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_FOLDER: z.string().default('drink-shop'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Cấu hình môi trường không hợp lệ:\n${z.prettifyError(result.error)}`);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === 'production';
