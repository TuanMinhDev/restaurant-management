import { createHash } from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from './app-error';

const UPLOAD_TIMEOUT_MS = 20_000;
const uploadResultSchema = z.object({ secure_url: z.url() });

function signParams(params: Record<string, string>) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(`${payload}${env.CLOUDINARY_API_SECRET}`).digest('hex');
}

export async function uploadToCloudinary(content: Buffer, mimeType: string) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_FOLDER } = env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError(503, 'IMAGE_STORAGE_NOT_CONFIGURED', 'Chưa cấu hình Cloudinary nên chưa tải ảnh lên được');
  }
  const params = { folder: CLOUDINARY_FOLDER, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  Object.entries({ ...params, api_key: CLOUDINARY_API_KEY, signature: signParams(params) }).forEach(([key, value]) =>
    body.set(key, value),
  );
  body.set('file', new Blob([new Uint8Array(content)], { type: mimeType }));
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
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
