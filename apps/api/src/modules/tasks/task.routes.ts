import { PERMISSIONS, idParamSchema, taskQuerySchema, taskSchema, taskStatusSchema } from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as taskService from './task.service';

export const taskRouter = Router();
const canManage = requirePermission(PERMISSIONS.TASK_MANAGE);

taskRouter.use(requireAuth);
taskRouter.get(
  '/',
  defineHandler({ query: taskQuerySchema }, ({ auth, query }) => taskService.listTasks(auth, query)),
);
taskRouter.post(
  '/',
  canManage,
  defineHandler({ body: taskSchema, status: 201 }, ({ auth, body }) => taskService.createTask(auth, body)),
);
taskRouter.put(
  '/:id',
  canManage,
  defineHandler({ params: idParamSchema, body: taskSchema }, ({ auth, params, body }) =>
    taskService.updateTask(auth, params.id, body),
  ),
);
taskRouter.post(
  '/:id/status',
  defineHandler({ params: idParamSchema, body: taskStatusSchema }, ({ auth, params, body }) =>
    taskService.updateTaskStatus(auth, params.id, body),
  ),
);
