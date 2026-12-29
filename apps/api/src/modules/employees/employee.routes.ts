import {
  PERMISSIONS,
  branchQuerySchema,
  employeeQuerySchema,
  employeeSchema,
  idParamSchema,
  positionSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as employeeService from './employee.service';
import * as positionService from './position.service';

export const employeeRouter = Router();
const canManage = requirePermission(PERMISSIONS.EMPLOYEE_MANAGE);

employeeRouter.use(requireAuth);
employeeRouter.get(
  '/',
  requirePermission(PERMISSIONS.EMPLOYEE_VIEW),
  defineHandler({ query: employeeQuerySchema }, ({ auth, query }) => employeeService.listEmployees(auth, query)),
);
employeeRouter.get(
  '/coworkers',
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => employeeService.listCoworkers(auth, query.branchId)),
);
employeeRouter.get(
  '/assignees',
  requirePermission(PERMISSIONS.TASK_MANAGE, PERMISSIONS.INCIDENT_MANAGE, PERMISSIONS.FEEDBACK_MANAGE),
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) => employeeService.listAssignees(auth, query.branchId)),
);
employeeRouter.get(
  '/positions',
  requirePermission(PERMISSIONS.EMPLOYEE_VIEW, PERMISSIONS.SCHEDULE_MANAGE),
  defineHandler({}, () => positionService.listPositions()),
);
employeeRouter.post(
  '/positions',
  canManage,
  defineHandler({ body: positionSchema, status: 201 }, ({ auth, body }) => positionService.createPosition(auth, body)),
);
employeeRouter.put(
  '/positions/:id',
  canManage,
  defineHandler({ params: idParamSchema, body: positionSchema }, ({ auth, params, body }) =>
    positionService.updatePosition(auth, params.id, body),
  ),
);
employeeRouter.put(
  '/:id',
  canManage,
  defineHandler({ params: idParamSchema, body: employeeSchema }, ({ auth, params, body }) =>
    employeeService.updateEmployee(auth, params.id, body),
  ),
);
