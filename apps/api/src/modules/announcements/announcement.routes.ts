import { PERMISSIONS, announcementQuerySchema, announcementSchema, idParamSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as announcementService from './announcement.service';

export const announcementRouter = Router();
const canManage = requirePermission(PERMISSIONS.ANNOUNCEMENT_MANAGE);

announcementRouter.use(requireAuth);
announcementRouter.get(
  '/',
  defineHandler({ query: announcementQuerySchema }, ({ auth, query }) =>
    announcementService.listAnnouncements(auth, query),
  ),
);
announcementRouter.post(
  '/',
  canManage,
  defineHandler({ body: announcementSchema, status: 201 }, ({ auth, body }) =>
    announcementService.createAnnouncement(auth, body),
  ),
);
announcementRouter.delete(
  '/:id',
  canManage,
  defineHandler({ params: idParamSchema }, ({ auth, params }) =>
    announcementService.deleteAnnouncement(auth, params.id),
  ),
);
announcementRouter.post(
  '/:id/read',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => announcementService.confirmRead(auth, params.id)),
);
announcementRouter.get(
  '/:id/readers',
  canManage,
  defineHandler({ params: idParamSchema }, ({ auth, params }) => announcementService.listReaders(auth, params.id)),
);
