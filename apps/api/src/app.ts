import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env';
import { logger } from './config/logger';
import { authenticate } from './middlewares/authenticate';
import { errorHandler, notFoundHandler } from './middlewares/error-handler';
import { verifyOrigin } from './middlewares/verify-origin';
import { apiRouter } from './routes';

export function createApp() {
  const app = express();
  app.set('trust proxy', env.VERCEL ? 1 : 'loopback');
  app.use(
    pinoHttp({
      logger,
      serializers: { req: ({ method, url }) => ({ method, url }), res: ({ statusCode }) => ({ statusCode }) },
    }),
  );
  app.use(helmet());
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api', verifyOrigin, express.json({ limit: '200kb' }), cookieParser(), authenticate, apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
