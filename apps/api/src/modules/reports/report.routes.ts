import { PERMISSIONS, monthlyReportQuerySchema, overviewQuerySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { getCustomerReport } from './customer-report.service';
import { getFinanceReport } from './finance.service';
import { getOverview } from './report.service';
import { getSalesReport } from './sales.service';
import { getWorkforceReport } from './workforce.service';

export const reportRouter = Router();
const canView = requirePermission(PERMISSIONS.REPORT_VIEW);

reportRouter.get(
  '/overview',
  requirePermission(PERMISSIONS.DASHBOARD_VIEW),
  defineHandler({ query: overviewQuerySchema }, ({ auth, query }) => getOverview(auth, query)),
);
reportRouter.get(
  '/sales',
  canView,
  defineHandler({ query: overviewQuerySchema }, ({ auth, query }) => getSalesReport(auth, query)),
);
reportRouter.get(
  '/customers',
  canView,
  defineHandler({ query: overviewQuerySchema }, ({ auth, query }) => getCustomerReport(auth, query)),
);
reportRouter.get(
  '/workforce',
  canView,
  defineHandler({ query: monthlyReportQuerySchema }, ({ auth, query }) => getWorkforceReport(auth, query)),
);
reportRouter.get(
  '/finance',
  requirePermission(PERMISSIONS.REPORT_FINANCE),
  defineHandler({ query: monthlyReportQuerySchema }, ({ auth, query }) => getFinanceReport(auth, query)),
);
