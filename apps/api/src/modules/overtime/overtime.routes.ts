import { PERMISSIONS, idParamSchema, overtimeSchema, requestQuerySchema, reviewSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as overtimeService from './overtime.service';

export const overtimeRouter = Router();

overtimeRouter.use(requireAuth);
overtimeRouter.get(
  '/',
  defineHandler({ query: requestQuerySchema }, ({ auth, query }) => overtimeService.listOvertime(auth, query)),
);
overtimeRouter.post(
  '/',
  defineHandler({ body: overtimeSchema, status: 201 }, ({ auth, body }) => overtimeService.createOvertime(auth, body)),
);
overtimeRouter.post(
  '/:id/cancel',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => overtimeService.cancelOvertime(auth, params.id)),
);
overtimeRouter.post(
  '/:id/review',
  requirePermission(PERMISSIONS.ATTENDANCE_MANAGE),
  defineHandler({ params: idParamSchema, body: reviewSchema }, ({ auth, params, body }) =>
    overtimeService.reviewOvertime(auth, params.id, body),
  ),
);
