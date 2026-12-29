import {
  PERMISSIONS,
  attendanceActionSchema,
  attendancePolicySchema,
  attendanceQuerySchema,
  attendanceRequestSchema,
  attendanceSummaryQuerySchema,
  branchQuerySchema,
  idParamSchema,
  networkSchema,
  requestQuerySchema,
  reviewSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as requestService from './attendance-request.service';
import * as settingsService from './attendance-settings.service';
import { getAttendanceSummary } from './attendance-summary.service';
import * as attendanceService from './attendance.service';

export const attendanceRouter = Router();
const canManage = requirePermission(PERMISSIONS.ATTENDANCE_MANAGE);

attendanceRouter.use(requireAuth);
attendanceRouter.get(
  '/',
  requirePermission(PERMISSIONS.ATTENDANCE_VIEW),
  defineHandler({ query: attendanceQuerySchema }, ({ auth, query }) => attendanceService.listAttendance(auth, query)),
);
attendanceRouter.get(
  '/summary',
  requirePermission(PERMISSIONS.ATTENDANCE_VIEW),
  defineHandler({ query: attendanceSummaryQuerySchema }, ({ auth, query }) => getAttendanceSummary(auth, query)),
);
attendanceRouter.get(
  '/today',
  defineHandler({}, ({ auth }) => attendanceService.getTodayShifts(auth)),
);
attendanceRouter.post(
  '/check-in',
  defineHandler({ body: attendanceActionSchema }, ({ auth, body }) =>
    attendanceService.recordAttendance(auth, body.assignmentId, 'CHECK_IN'),
  ),
);
attendanceRouter.post(
  '/check-out',
  defineHandler({ body: attendanceActionSchema }, ({ auth, body }) =>
    attendanceService.recordAttendance(auth, body.assignmentId, 'CHECK_OUT'),
  ),
);

attendanceRouter.get(
  '/requests',
  defineHandler({ query: requestQuerySchema }, ({ auth, query }) => requestService.listAttendanceRequests(auth, query)),
);
attendanceRouter.post(
  '/requests',
  defineHandler({ body: attendanceRequestSchema, status: 201 }, ({ auth, body }) =>
    requestService.createAttendanceRequest(auth, body),
  ),
);
attendanceRouter.post(
  '/requests/:id/cancel',
  defineHandler({ params: idParamSchema }, ({ auth, params }) =>
    requestService.cancelAttendanceRequest(auth, params.id),
  ),
);
attendanceRouter.post(
  '/requests/:id/review',
  canManage,
  defineHandler({ params: idParamSchema, body: reviewSchema }, ({ auth, params, body }) =>
    requestService.reviewAttendanceRequest(auth, params.id, body),
  ),
);

attendanceRouter.get(
  '/settings',
  canManage,
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => settingsService.getSettings(auth, query.branchId)),
);
attendanceRouter.put(
  '/settings',
  canManage,
  defineHandler({ query: branchQuerySchema, body: attendancePolicySchema }, ({ auth, query, body }) =>
    settingsService.updatePolicy(auth, query.branchId, body),
  ),
);
attendanceRouter.post(
  '/networks',
  canManage,
  defineHandler({ query: branchQuerySchema, body: networkSchema }, ({ auth, query, body }) =>
    settingsService.addNetwork(auth, query.branchId, body),
  ),
);
attendanceRouter.delete(
  '/networks/:id',
  canManage,
  defineHandler({ params: idParamSchema }, ({ auth, params }) => settingsService.removeNetwork(auth, params.id)),
);
