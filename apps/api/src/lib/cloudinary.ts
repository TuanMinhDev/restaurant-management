import { createHash } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from './app-error';

const UPLOAD_TIMEOUT_MS = 20_000;
const UPLOAD_FOLDER = 'drink-shop';
const uploadResultSchema = z.object({ secure_url: z.url() });

function signParams(params: Record<string, string>, apiSecret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
}

export async function uploadToCloudinary(content: Buffer, mimeType: string) {
  if (!env.CLOUDINARY_URL) {
    throw new AppError(503, 'IMAGE_STORAGE_NOT_CONFIGURED', 'Chưa cấu hình Cloudinary nên chưa tải ảnh lên được');
  }
  const { hostname: cloudName, username: apiKey, password: apiSecret } = new URL(env.CLOUDINARY_URL);
  const params = { folder: UPLOAD_FOLDER, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  Object.entries({ ...params, api_key: apiKey, signature: signParams(params, apiSecret) }).forEach(([key, value]) =>
    body.set(key, value),
  );
  body.set('file', new Blob([new Uint8Array(content)], { type: mimeType }));
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Cloudinary trả về mã ${response.status}`);
    return uploadResultSchema.parse(await response.json()).secure_url;
  } catch (error) {
    logger.error({ err: error }, 'Tải ảnh lên Cloudinary thất bại');
    throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Không tải được ảnh lên Cloudinary, vui lòng thử lại');
  }
}
