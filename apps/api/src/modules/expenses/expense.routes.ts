import { PERMISSIONS, expenseQuerySchema, expenseSchema, idParamSchema, reviewSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import * as expenseService from './expense.service';

export const expenseRouter = Router();
const params = idParamSchema;
const canManage = requirePermission(PERMISSIONS.EXPENSE_MANAGE);

expenseRouter.get(
  '/',
  requirePermission(PERMISSIONS.EXPENSE_MANAGE, PERMISSIONS.EXPENSE_APPROVE),
  defineHandler({ query: expenseQuerySchema }, ({ auth, query }) => expenseService.listExpenses(auth, query)),
);
expenseRouter.post(
  '/',
  canManage,
  defineHandler({ body: expenseSchema, status: 201 }, ({ auth, body }) => expenseService.createExpense(auth, body)),
);
expenseRouter.post(
  '/:id/cancel',
  canManage,
  defineHandler({ params }, (context) => expenseService.cancelExpense(context.auth, context.params.id)),
);
expenseRouter.post(
  '/:id/review',
  requirePermission(PERMISSIONS.EXPENSE_APPROVE),
  defineHandler({ params, body: reviewSchema }, (context) =>
    expenseService.reviewExpense(context.auth, context.params.id, context.body),
  ),
);
