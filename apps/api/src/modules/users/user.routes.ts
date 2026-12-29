import { PERMISSIONS } from '@restaurant/shared';
import { Router } from 'express';
import { requirePermission } from '../../middlewares/authenticate';
import * as controller from './user.controller';

export const userRouter = Router();
const canManage = requirePermission(PERMISSIONS.USER_MANAGE);

userRouter.get('/', requirePermission(PERMISSIONS.USER_VIEW), controller.listUsers);
userRouter.post('/', canManage, controller.createUser);
userRouter.put('/:id', canManage, controller.updateUser);
userRouter.put('/:id/status', canManage, controller.updateUserStatus);
userRouter.put('/:id/password', canManage, controller.resetPassword);
