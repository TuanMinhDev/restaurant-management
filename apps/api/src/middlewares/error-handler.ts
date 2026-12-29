import type { ApiErrorBody } from '@restaurant/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { logger } from '../config/logger';
import { AppError, notFound } from '../lib/app-error';
import { isLockConflict } from '../lib/prisma-error';

const isClientError = (error: unknown): error is { status: number } =>
  typeof error === 'object' &&
  error !== null &&
  'status' in error &&
  typeof error.status === 'number' &&
  error.status >= 400 &&
  error.status < 500;

function toResponse(error: unknown): { status: number; body: ApiErrorBody } {
  if (error instanceof AppError) {
    return { status: error.status, body: { code: error.code, message: error.message, fields: error.fields } };
  }
  if (error instanceof ZodError) {
    const fields = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.'), issue.message]));
    return {
      status: 422,
      body: { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Dữ liệu không hợp lệ', fields },
    };
  }
  if (error instanceof MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Ảnh tối đa 3 MB' : 'Tệp tải lên không hợp lệ';
    return { status: 422, body: { code: 'UPLOAD_ERROR', message } };
  }
  if (isLockConflict(error)) {
    return { status: 409, body: { code: 'CONFLICT', message: 'Dữ liệu đang được người khác sửa, hãy thử lại' } };
  }
  if (isClientError(error)) {
    return { status: error.status, body: { code: 'BAD_REQUEST', message: 'Yêu cầu không hợp lệ' } };
  }
  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Hệ thống gặp lỗi, vui lòng thử lại' } };
}

export const notFoundHandler: RequestHandler = () => {
  throw notFound('Đường dẫn không tồn tại');
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const { status, body } = toResponse(error);
  if (status === 500) logger.error({ err: error, method: req.method, url: req.originalUrl });
  res.status(status).json(body);
};
