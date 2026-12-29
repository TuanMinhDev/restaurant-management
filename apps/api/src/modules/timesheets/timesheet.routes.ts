import { PERMISSIONS, monthQuerySchema, timesheetQuerySchema, unlockTimesheetSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as timesheetService from './timesheet.service';

export const timesheetRouter = Router();
const canLock = requirePermission(PERMISSIONS.TIMESHEET_LOCK);

timesheetRouter.use(requireAuth);
timesheetRouter.get(
  '/',
  requirePermission(PERMISSIONS.ATTENDANCE_VIEW),
  defineHandler({ query: timesheetQuerySchema }, ({ auth, query }) => timesheetService.getTimesheet(auth, query)),
);
timesheetRouter.get(
  '/mine',
  defineHandler({ query: monthQuerySchema }, ({ auth, query }) => timesheetService.getMyTimesheet(auth, query.month)),
);
timesheetRouter.post(
  '/lock',
  canLock,
  defineHandler({ body: timesheetQuerySchema }, ({ auth, body }) => timesheetService.lockTimesheet(auth, body)),
);
timesheetRouter.post(
  '/unlock',
  canLock,
  defineHandler({ body: unlockTimesheetSchema }, ({ auth, body }) => timesheetService.unlockTimesheet(auth, body)),
);
