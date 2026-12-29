import {
  PERMISSIONS,
  branchQuerySchema,
  checklistCheckSchema,
  checklistQuerySchema,
  checklistTemplateSchema,
  idParamSchema,
} from '@restaurant/shared';
import { Router } from 'express';
import { defineHandler } from '../../lib/define-handler';
import { requireAuth, requirePermission } from '../../middlewares/authenticate';
import * as templateService from './checklist-template.service';
import * as checklistService from './checklist.service';

export const checklistRouter = Router();
const canManage = requirePermission(PERMISSIONS.CHECKLIST_MANAGE);

checklistRouter.use(requireAuth);
checklistRouter.get(
  '/',
  defineHandler({ query: checklistQuerySchema }, ({ auth, query }) =>
    checklistService.listDailyChecklists(auth, query),
  ),
);
checklistRouter.put(
  '/items/:id/check',
  defineHandler({ params: idParamSchema, body: checklistCheckSchema }, ({ auth, params, body }) =>
    checklistService.setItemCheck(auth, params.id, body),
  ),
);
checklistRouter.get(
  '/templates',
  canManage,
  defineHandler({ query: branchQuerySchema }, ({ auth, query }) =>
    templateService.listChecklistTemplates(auth, query.branchId),
  ),
);
checklistRouter.post(
  '/templates',
  canManage,
  defineHandler({ query: branchQuerySchema, body: checklistTemplateSchema, status: 201 }, ({ auth, query, body }) =>
    templateService.createChecklistTemplate(auth, query.branchId, body),
  ),
);
checklistRouter.put(
  '/templates/:id',
  canManage,
  defineHandler({ params: idParamSchema, body: checklistTemplateSchema }, ({ auth, params, body }) =>
    templateService.updateChecklistTemplate(auth, params.id, body),
  ),
);
