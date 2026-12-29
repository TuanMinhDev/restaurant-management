import {
  PERMISSIONS,
  adjustmentQuerySchema,
  adjustmentSchema,
  idParamSchema,
  payrollQuerySchema,
  reviewSchema,
  salaryProfileSchema,
  salaryQuerySchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as adjustmentService from './adjustment.service';
import * as payrollService from './payroll.service';
import * as salaryService from './salary.service';

export const payrollRouter = Router();
const canManage = requirePermission(PERMISSIONS.PAYROLL_MANAGE);
const canApprove = requirePermission(PERMISSIONS.PAYROLL_APPROVE);
const params = idParamSchema;

payrollRouter.use(requireAuth);
payrollRouter.get(
  '/payslips/mine',
  defineHandler({}, ({ auth }) => payrollService.listMyPayslips(auth)),
);
payrollRouter.post(
  '/payslips/:id/acknowledge',
  defineHandler({ params }, (context) => payrollService.acknowledgePayslip(context.auth, context.params.id)),
);
payrollRouter.get(
  '/adjustments',
  defineHandler({ query: adjustmentQuerySchema }, ({ auth, query }) => adjustmentService.listAdjustments(auth, query)),
);
payrollRouter.post(
  '/adjustments',
  defineHandler({ body: adjustmentSchema, status: 201 }, ({ auth, body }) =>
    adjustmentService.createAdjustment(auth, body),
  ),
);
payrollRouter.post(
  '/adjustments/:id/cancel',
  defineHandler({ params }, (context) => adjustmentService.cancelAdjustment(context.auth, context.params.id)),
);
payrollRouter.post(
  '/adjustments/:id/review',
  canManage,
  defineHandler({ params, body: reviewSchema }, (context) =>
    adjustmentService.reviewAdjustment(context.auth, context.params.id, context.body),
  ),
);
payrollRouter.get(
  '/salaries',
  canManage,
  defineHandler({ query: salaryQuerySchema }, ({ auth, query }) => salaryService.listSalaries(auth, query.branchId)),
);
payrollRouter.put(
  '/salaries/:id',
  canManage,
  defineHandler({ params, body: salaryProfileSchema }, (context) =>
    salaryService.saveSalary(context.auth, context.params.id, context.body),
  ),
);
payrollRouter.get(
  '/period',
  requirePermission(PERMISSIONS.PAYROLL_MANAGE, PERMISSIONS.PAYROLL_APPROVE),
  defineHandler({ query: payrollQuerySchema }, ({ auth, query }) => payrollService.getPeriod(auth, query)),
);
payrollRouter.post(
  '/calculate',
  canManage,
  defineHandler({ body: payrollQuerySchema }, ({ auth, body }) => payrollService.calculatePayroll(auth, body)),
);
payrollRouter.post(
  '/submit',
  canManage,
  defineHandler({ body: payrollQuerySchema }, ({ auth, body }) => payrollService.submitPayroll(auth, body)),
);
payrollRouter.post(
  '/:id/review',
  canApprove,
  defineHandler({ params, body: reviewSchema }, (context) =>
    payrollService.reviewPayroll(context.auth, context.params.id, context.body),
  ),
);
payrollRouter.post(
  '/:id/pay',
  canApprove,
  defineHandler({ params }, (context) => payrollService.payPayroll(context.auth, context.params.id)),
);
