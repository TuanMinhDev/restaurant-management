import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { forbidden } from '../lib/app-error';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export const verifyOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (!SAFE_METHODS.includes(req.method) && origin && origin !== env.WEB_ORIGIN) {
    throw forbidden('Nguồn yêu cầu không hợp lệ');
  }
  next();
};
