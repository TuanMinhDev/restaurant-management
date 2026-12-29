import {
  PERMISSIONS,
  acceptSchema,
  attendanceActionSchema,
  idParamSchema,
  requestQuerySchema,
  reviewSchema,
  shiftSwapSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as swapService from './swap.service';

export const swapRouter = Router();

swapRouter.use(requireAuth);
swapRouter.get(
  '/',
  defineHandler({ query: requestQuerySchema }, ({ auth, query }) => swapService.listSwaps(auth, query)),
);
swapRouter.get(
  '/candidates',
  defineHandler({ query: attendanceActionSchema }, ({ auth, query }) =>
    swapService.listSwapCandidates(auth, query.assignmentId),
  ),
);
swapRouter.post(
  '/',
  defineHandler({ body: shiftSwapSchema, status: 201 }, ({ auth, body }) => swapService.createSwap(auth, body)),
);
swapRouter.post(
  '/:id/cancel',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => swapService.cancelSwap(auth, params.id)),
);
swapRouter.post(
  '/:id/respond',
  defineHandler({ params: idParamSchema, body: acceptSchema }, ({ auth, params, body }) =>
    swapService.respondToSwap(auth, params.id, body.isAccepted),
  ),
);
swapRouter.post(
  '/:id/review',
  requirePermission(PERMISSIONS.SCHEDULE_MANAGE),
  defineHandler({ params: idParamSchema, body: reviewSchema }, ({ auth, params, body }) =>
    swapService.reviewSwap(auth, params.id, body),
  ),
);
