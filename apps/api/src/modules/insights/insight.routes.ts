import { PERMISSIONS, branchQuerySchema, overviewQuerySchema, staffingQuerySchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { listAnomalies } from './anomaly.service';
import { getDemandForecast } from './forecast.service';
import { getMenuInsight } from './menu-insight.service';
import { getStaffingInsight } from './staffing.service';

export const insightRouter = Router();

insightRouter.use(requirePermission(PERMISSIONS.INSIGHT_VIEW));
insightRouter.get(
  '/anomalies',
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => listAnomalies(auth, query.branchId)),
);
insightRouter.get(
  '/forecast',
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => getDemandForecast(auth, query.branchId)),
);
insightRouter.get(
  '/menu',
  defineHandler({ query: overviewQuerySchema }, ({ auth, query }) => getMenuInsight(auth, query)),
);
insightRouter.get(
  '/staffing',
  defineHandler({ query: staffingQuerySchema }, ({ auth, query }) => getStaffingInsight(auth, query)),
);
