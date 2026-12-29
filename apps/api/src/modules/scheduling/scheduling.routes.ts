import {
  PERMISSIONS,
  assignmentSchema,
  branchQuerySchema,
  createScheduleSchema,
  idParamSchema,
  idSchema,
  registrationReviewSchema,
  scheduleDeadlineSchema,
  scheduleQuerySchema,
  shiftSchema,
  shiftTemplateSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requirePermission } from '../../middlewares/authenticate';
import { autoAssign } from './auto-assign.service';
import * as boardService from './schedule-board.service';
import * as scheduleService from './schedule.service';
import * as shiftService from './shift.service';
import * as templateService from './shift-template.service';

export const schedulingRouter = Router();

schedulingRouter.use(requirePermission(PERMISSIONS.SCHEDULE_MANAGE));

schedulingRouter.get(
  '/templates',
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => templateService.listTemplates(auth, query.branchId)),
);
schedulingRouter.post(
  '/templates',
  defineHandler({ query: branchQuerySchema, body: shiftTemplateSchema, status: 201 }, ({ auth, query, body }) =>
    templateService.createTemplate(auth, query.branchId, body),
  ),
);
schedulingRouter.put(
  '/templates/:id',
  defineHandler({ params: idParamSchema, body: shiftTemplateSchema }, ({ auth, params, body }) =>
    templateService.updateTemplate(auth, params.id, body),
  ),
);
schedulingRouter.delete(
  '/templates/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => templateService.deleteTemplate(auth, params.id)),
);

schedulingRouter.get(
  '/schedules',
  defineHandler({ query: scheduleQuerySchema }, ({ auth, query }) =>
    boardService.getScheduleBoard(auth, query.branchId, query.weekStart),
  ),
);
schedulingRouter.post(
  '/schedules',
  defineHandler({ body: createScheduleSchema, status: 201 }, ({ auth, body }) =>
    scheduleService.createSchedule(auth, body),
  ),
);
schedulingRouter.post(
  '/schedules/:id/open',
  defineHandler({ params: idParamSchema, body: scheduleDeadlineSchema }, ({ auth, params, body }) =>
    scheduleService.openRegistration(auth, params.id, body.registrationDeadline),
  ),
);
schedulingRouter.post(
  '/schedules/:id/auto-assign',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => autoAssign(auth, params.id)),
);
schedulingRouter.post(
  '/schedules/:id/publish',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => scheduleService.publishSchedule(auth, params.id)),
);
schedulingRouter.post(
  '/schedules/:id/shifts',
  defineHandler({ params: idParamSchema, body: shiftSchema, status: 201 }, ({ auth, params, body }) =>
    shiftService.createShift(auth, params.id, body),
  ),
);

schedulingRouter.put(
  '/shifts/:id',
  defineHandler({ params: idParamSchema, body: shiftSchema }, ({ auth, params, body }) =>
    shiftService.updateShift(auth, params.id, body),
  ),
);
schedulingRouter.delete(
  '/shifts/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => shiftService.deleteShift(auth, params.id)),
);
schedulingRouter.post(
  '/shifts/:id/assignments',
  defineHandler({ params: idParamSchema, body: assignmentSchema }, ({ auth, params, body }) =>
    shiftService.assignEmployee(auth, params.id, body),
  ),
);
schedulingRouter.put(
  '/shifts/:id/registrations/:userId',
  defineHandler(
    { params: idParamSchema.extend({ userId: idSchema }), body: registrationReviewSchema },
    ({ auth, params, body }) => shiftService.reviewRegistration(auth, params.id, params.userId, body.status),
  ),
);
schedulingRouter.delete(
  '/assignments/:id',
  defineHandler({ params: idParamSchema }, ({ auth, params }) => shiftService.removeAssignment(auth, params.id)),
);
