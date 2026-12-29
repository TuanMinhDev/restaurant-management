import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { RateLimitStore } from '../lib/rate-limit-store';

const WINDOW_MS = 15 * 60 * 1000;

const createLimiter = (limit: number, includePhone: boolean) =>
  rateLimit({
    store: new RateLimitStore(includePhone ? 'auth-phone' : 'auth-ip'),
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const ip = ipKeyGenerator(req.ip ?? '');
      return includePhone ? `${ip}:${String(req.body?.phone ?? '').replace(/\D/g, '')}` : ip;
    },
    message: { code: 'TOO_MANY_REQUESTS', message: 'Bạn thử quá nhiều lần, hãy đợi 15 phút' },
  });

export const authRateLimit = [createLimiter(50, false), createLimiter(8, true)];
