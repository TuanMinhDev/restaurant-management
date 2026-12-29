import cookieParser from 'cookie-parser';
import cors from 'cors';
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
  app.set('trust proxy', env.TRUSTED_PROXIES);
  app.use(
    pinoHttp({
      logger,
      serializers: { req: ({ method, url }) => ({ method, url }), res: ({ statusCode }) => ({ statusCode }) },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api', verifyOrigin, express.json({ limit: '200kb' }), cookieParser(), authenticate, apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
