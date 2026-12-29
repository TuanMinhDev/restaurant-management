import type { RequestHandler } from 'express';
import { forbidden } from '../lib/app-error';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export const verifyOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  const isSameSite = !origin || (URL.canParse(origin) && new URL(origin).host === req.get('host'));
  if (!SAFE_METHODS.includes(req.method) && !isSameSite) throw forbidden('Nguồn yêu cầu không hợp lệ');
  next();
};
