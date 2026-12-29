import { idParamSchema, roleSchema } from '@restaurant/shared';
import { defineHandler } from '../../lib/define-handler';
import * as roleService from './role.service';

export const listRoleOptions = defineHandler({}, () => roleService.listRoleOptions());

export const listRoles = defineHandler({}, () => roleService.listRoles());

export const createRole = defineHandler({ body: roleSchema, status: 201 }, ({ auth, body }) =>
  roleService.createRole(auth, body),
);

export const updateRole = defineHandler({ params: idParamSchema, body: roleSchema }, ({ auth, params, body }) =>
  roleService.updateRole(auth, params.id, body),
);

export const deleteRole = defineHandler({ params: idParamSchema }, ({ auth, params }) =>
  roleService.deleteRole(auth, params.id),
);
