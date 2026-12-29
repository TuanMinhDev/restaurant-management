import {
  createUserSchema,
  idParamSchema,
  resetPasswordSchema,
  updateUserSchema,
  updateUserStatusSchema,
  userQuerySchema,
} from '@restaurant/shared';
import { defineHandler } from '../../lib/define-handler';
import * as userService from './user.service';

export const listUsers = defineHandler({ query: userQuerySchema }, ({ auth, query }) =>
  userService.listUsers(auth, query),
);

export const createUser = defineHandler({ body: createUserSchema, status: 201 }, ({ auth, body }) =>
  userService.createUser(auth, body),
);

export const updateUser = defineHandler({ params: idParamSchema, body: updateUserSchema }, ({ auth, params, body }) =>
  userService.updateUser(auth, params.id, body),
);

export const updateUserStatus = defineHandler(
  { params: idParamSchema, body: updateUserStatusSchema },
  ({ auth, params, body }) => userService.updateUserStatus(auth, params.id, body.status),
);

export const resetPassword = defineHandler(
  { params: idParamSchema, body: resetPasswordSchema },
  ({ auth, params, body }) => userService.resetPassword(auth, params.id, body.password),
);
