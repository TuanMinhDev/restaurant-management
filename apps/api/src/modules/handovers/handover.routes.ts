import {
  PERMISSIONS,
  handoverQuerySchema,
  handoverResponseSchema,
  handoverReviewSchema,
  handoverSchema,
  idParamSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as handoverService from './handover.service';

export const handoverRouter = Router();

handoverRouter.use(requireAuth);
handoverRouter.get(
  '/',
  defineHandler({ query: handoverQuerySchema }, ({ auth, query }) => handoverService.listHandovers(auth, query)),
);
handoverRouter.post(
  '/',
  defineHandler({ body: handoverSchema, status: 201 }, ({ auth, body }) => handoverService.createHandover(auth, body)),
);
handoverRouter.post(
  '/:id/respond',
  defineHandler({ params: idParamSchema, body: handoverResponseSchema }, ({ auth, params, body }) =>
    handoverService.respondToHandover(auth, params.id, body),
  ),
);
handoverRouter.post(
  '/:id/review',
  requirePermission(PERMISSIONS.HANDOVER_VIEW),
  defineHandler({ params: idParamSchema, body: handoverReviewSchema }, ({ auth, params, body }) =>
    handoverService.reviewHandover(auth, params.id, body.note),
  ),
);
