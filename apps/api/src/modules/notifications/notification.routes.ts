import { idParamSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth } from '../../middlewares/authenticate';
import { listNotifications, markAsRead } from './notification.service';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);
notificationRouter.get(
  '/',
  defineHandler({}, ({ auth }) => listNotifications(auth.userId)),
);
notificationRouter.post(
  '/read-all',
  defineHandler({}, ({ auth }) => markAsRead(auth.userId)),
);
notificationRouter.post(
  '/:id/read',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => markAsRead(auth.userId, params.id)),
);
