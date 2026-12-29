import {
  PERMISSIONS,
  bankTransferQuerySchema,
  branchQuerySchema,
  cashMovementSchema,
  cashReviewSchema,
  cashSessionQuerySchema,
  closeCashSessionSchema,
  idParamSchema,
  openCashSessionSchema,
  reconcileSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import * as cashSessionService from './cash-session.service';
import * as reconciliationService from './reconciliation.service';

export const cashierRouter = Router();
const params = idParamSchema;
const canCollect = requirePermission(PERMISSIONS.PAYMENT_CONFIRM);
const canManage = requirePermission(PERMISSIONS.CASH_MANAGE);
const canView = requirePermission(PERMISSIONS.PAYMENT_CONFIRM, PERMISSIONS.CASH_MANAGE);

cashierRouter.get(
  '/session',
  canCollect,
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) =>
    cashSessionService.getCurrentSession(auth, query.branchId),
  ),
);
cashierRouter.post(
  '/session',
  canCollect,
  defineHandler({ body: openCashSessionSchema, status: 201 }, ({ auth, body }) =>
    cashSessionService.openCashSession(auth, body),
  ),
);
cashierRouter.post(
  '/session/movements',
  canCollect,
  defineHandler({ query: branchQuerySchema, body: cashMovementSchema }, ({ auth, query, body }) =>
    cashSessionService.addCashMovement(auth, query.branchId, body),
  ),
);
cashierRouter.post(
  '/session/close',
  canCollect,
  defineHandler({ query: branchQuerySchema, body: closeCashSessionSchema }, ({ auth, query, body }) =>
    cashSessionService.closeCashSession(auth, query.branchId, body),
  ),
);
cashierRouter.get(
  '/sessions',
  canView,
  defineHandler({ query: cashSessionQuerySchema }, ({ auth, query }) =>
    cashSessionService.listCashSessions(auth, query),
  ),
);
cashierRouter.get(
  '/sessions/:id',
  canView,
  defineHandler({ params }, (context) => cashSessionService.getCashSession(context.auth, context.params.id)),
);
cashierRouter.post(
  '/sessions/:id/review',
  canManage,
  defineHandler({ params, body: cashReviewSchema }, (context) =>
    cashSessionService.reviewCashSession(context.auth, context.params.id, context.body.note),
  ),
);
cashierRouter.get(
  '/transfers',
  canManage,
  defineHandler({ query: bankTransferQuerySchema }, ({ auth, query }) =>
    reconciliationService.listTransfers(auth, query),
  ),
);
cashierRouter.post(
  '/transfers/:id/reconcile',
  canManage,
  defineHandler({ params, body: reconcileSchema }, (context) =>
    reconciliationService.reconcileTransfer(context.auth, context.params.id, context.body.isReconciled),
  ),
);
