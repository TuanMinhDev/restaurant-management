import { PERMISSIONS } from '@restaurant/shared';
import { Router } from 'express';
import { requirePermission } from '../../middlewares/authenticate';
import * as controller from './role.controller';

export const roleRouter = Router();
const canManage = requirePermission(PERMISSIONS.ROLE_MANAGE);

roleRouter.get(
  '/options',
  requirePermission(PERMISSIONS.USER_VIEW, PERMISSIONS.ROLE_MANAGE),
  controller.listRoleOptions,
);
roleRouter.get('/', canManage, controller.listRoles);
roleRouter.post('/', canManage, controller.createRole);
roleRouter.put('/:id', canManage, controller.updateRole);
roleRouter.delete('/:id', canManage, controller.deleteRole);
