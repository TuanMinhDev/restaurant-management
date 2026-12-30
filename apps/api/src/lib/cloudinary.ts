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

const MENU_FOLDER = `${UPLOAD_FOLDER}/menu`;
const BRAND_FOLDER = `${UPLOAD_FOLDER}/brand/`;
const PUBLIC_ID_PATTERN = /^\/([\w-]+)\/image\/upload\/(?:v\d+\/)?(.+)\.\w+$/;

function getAccount() {
  if (!env.CLOUDINARY_URL) return null;
  const { hostname: cloudName, username: apiKey, password: apiSecret } = new URL(env.CLOUDINARY_URL);
  return { cloudName, apiKey, apiSecret };
}

async function callCloudinary(action: 'upload' | 'destroy', params: Record<string, string>, file?: Blob) {
  const account = getAccount();
  if (!account) throw new Error('Chưa cấu hình Cloudinary');
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  Object.entries({ ...signed, api_key: account.apiKey, signature: signParams(signed, account.apiSecret) }).forEach(
    ([key, value]) => body.set(key, value),
  );
  if (file) body.set('file', file);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${account.cloudName}/image/${action}`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Cloudinary trả về mã ${response.status}`);
  return response.json();
}

export const getMenuPhotoUrl = (photo: string) => {
  const account = getAccount();
  return account ? `https://res.cloudinary.com/${account.cloudName}/image/upload/${MENU_FOLDER}/${photo}.webp` : null;
};

function getOwnPublicId(url: string) {
  const account = getAccount();
  const { hostname, pathname } = new URL(url);
  const [, cloudName, publicId] = PUBLIC_ID_PATTERN.exec(pathname) ?? [];
  const isOwn = hostname === 'res.cloudinary.com' && cloudName === account?.cloudName;
  const isRemovable = publicId?.startsWith(`${UPLOAD_FOLDER}/`) && !publicId.startsWith(BRAND_FOLDER);
  return isOwn && isRemovable ? publicId : null;
}

export async function uploadToCloudinary(content: Buffer, mimeType: string) {
  if (!env.CLOUDINARY_URL) {
    throw new AppError(503, 'IMAGE_STORAGE_NOT_CONFIGURED', 'Chưa cấu hình Cloudinary nên chưa tải ảnh lên được');
  }
  try {
    const file = new Blob([new Uint8Array(content)], { type: mimeType });
    const result = await callCloudinary('upload', { folder: UPLOAD_FOLDER }, file);
    return uploadResultSchema.parse(result).secure_url;
  } catch (error) {
    logger.error({ err: error }, 'Tải ảnh lên Cloudinary thất bại');
    throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Không tải được ảnh lên Cloudinary, vui lòng thử lại');
  }
}

export async function deleteFromCloudinary(url: string) {
  const publicId = getOwnPublicId(url);
  if (!publicId) return false;
  try {
    await callCloudinary('destroy', { public_id: publicId, invalidate: 'true' });
    return true;
  } catch (error) {
    logger.error({ err: error, publicId }, 'Xóa ảnh trên Cloudinary thất bại');
    return false;
  }
}
