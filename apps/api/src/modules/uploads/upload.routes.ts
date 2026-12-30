import { PERMISSIONS, releaseImageSchema } from '@restaurant/shared';
import { Router } from 'express';
import multer from 'multer';
import { badRequest } from '../../lib/app-error';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { releaseImage } from './image.service';
import { detectImageType } from './image-type';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } });

export const uploadRouter = Router();

uploadRouter.post(
  '/images',
  requirePermission(PERMISSIONS.MENU_MANAGE),
  upload.single('file'),
  defineHandler({ status: 201 }, async ({ req }) => {
    const mimeType = req.file && detectImageType(req.file.buffer);
    if (!req.file || !mimeType) throw badRequest('Chỉ nhận ảnh JPG, PNG hoặc WebP');
    return { url: await uploadToCloudinary(req.file.buffer, mimeType) };
  }),
);

uploadRouter.post(
  '/images/release',
  requirePermission(PERMISSIONS.MENU_MANAGE),
  defineHandler({ body: releaseImageSchema }, async ({ body }) => ({ isRemoved: await releaseImage(body.url) })),
);
