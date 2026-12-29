import { PERMISSIONS, idParamSchema, leaveRequestSchema, requestQuerySchema, reviewSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as leaveService from './leave.service';

export const leaveRouter = Router();

leaveRouter.use(requireAuth);
leaveRouter.get(
  '/',
  defineHandler({ query: requestQuerySchema }, ({ auth, query }) => leaveService.listLeaveRequests(auth, query)),
);
leaveRouter.post(
  '/',
  defineHandler({ body: leaveRequestSchema, status: 201 }, ({ auth, body }) =>
    leaveService.createLeaveRequest(auth, body),
  ),
);
leaveRouter.post(
  '/:id/cancel',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => leaveService.cancelLeaveRequest(auth, params.id)),
);
leaveRouter.post(
  '/:id/review',
  requirePermission(PERMISSIONS.LEAVE_REVIEW),
  defineHandler({ params: idParamSchema, body: reviewSchema }, ({ auth, params, body }) =>
    leaveService.reviewLeaveRequest(auth, params.id, body),
  ),
);
