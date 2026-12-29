import { randomUUID } from 'node:crypto';
import { type PermissionCode, ROLES, type RoleDetail, type RoleOption, type roleSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest, forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, can } from '../../lib/auth-context';
import { signalAccessChanged } from '../sync/signal.service';
import { recordAudit } from '../audit/audit.service';

type RoleInput = z.output<typeof roleSchema>;

const roleInclude = {
  permissions: { include: { permission: { select: { code: true } } } },
  users: { select: { userId: true } },
} satisfies Prisma.RoleInclude;

const toRoleDetail = (role: Prisma.RoleGetPayload<{ include: typeof roleInclude }>): RoleDetail => ({
  id: role.id,
  code: role.code,
  name: role.name,
  description: role.description,
  isSystem: role.isSystem,
  userCount: role.users.length,
  permissions: role.permissions.map(({ permission }) => permission.code as PermissionCode),
});

function assertCanGrant(auth: AuthContext, permissions: PermissionCode[]) {
  if (!permissions.every((permission) => can(auth, permission))) {
    throw forbidden('Bạn chỉ được cấp những quyền mình đang có');
  }
}

async function getPermissionLinks(db: DbClient, codes: PermissionCode[]) {
  const permissions = await db.permission.findMany({ where: { code: { in: codes } }, select: { id: true } });
  return permissions.map(({ id }) => ({ permissionId: id }));
}

async function getEditableRole(db: DbClient, auth: AuthContext, id: number) {
  const role = await db.role.findUnique({ where: { id }, include: roleInclude });
  if (!role) throw notFound('Không tìm thấy vai trò');
  if (role.code === ROLES.ADMIN) throw badRequest('Không thể sửa vai trò Admin');
  assertCanGrant(auth, toRoleDetail(role).permissions);
  return role;
}

export async function listRoleOptions(): Promise<RoleOption[]> {
  return prisma.role.findMany({ select: { id: true, code: true, name: true }, orderBy: { id: 'asc' } });
}

export async function listRoles() {
  const roles = await prisma.role.findMany({ include: roleInclude, orderBy: { id: 'asc' } });
  return roles.map(toRoleDetail);
}

export async function createRole(auth: AuthContext, { name, description, permissions }: RoleInput) {
  assertCanGrant(auth, permissions);
  return prisma.$transaction(async (tx) => {
    const role = await tx.role.create({
      data: {
        code: `CUSTOM_${randomUUID().slice(0, 8).toUpperCase()}`,
        name,
        description,
        permissions: { create: await getPermissionLinks(tx, permissions) },
      },
      include: roleInclude,
    });
    const created = toRoleDetail(role);
    await recordAudit(tx, auth, { action: 'role.create', entity: 'role', entityId: role.id, after: created });
    return created;
  });
}

export async function updateRole(auth: AuthContext, id: number, { name, description, permissions }: RoleInput) {
  assertCanGrant(auth, permissions);
  const { updated, userIds } = await prisma.$transaction(async (tx) => {
    const role = await getEditableRole(tx, auth, id);
    if (role.code === ROLES.CUSTOMER && permissions.length) throw badRequest('Khách hàng không được có quyền vận hành');
    await tx.rolePermission.deleteMany({ where: { roleId: id } });
    const after = await tx.role.update({
      where: { id },
      data: { name, description, permissions: { create: await getPermissionLinks(tx, permissions) } },
      include: roleInclude,
    });
    await recordAudit(tx, auth, {
      action: 'role.update',
      entity: 'role',
      entityId: id,
      before: toRoleDetail(role),
      after: toRoleDetail(after),
    });
    return { updated: toRoleDetail(after), userIds: role.users.map(({ userId }) => userId) };
  });
  await signalAccessChanged(userIds);
  return updated;
}

export async function deleteRole(auth: AuthContext, id: number) {
  await prisma.$transaction(async (tx) => {
    const role = await getEditableRole(tx, auth, id);
    if (role.isSystem) throw badRequest('Không thể xóa vai trò mặc định');
    if (role.users.length) throw badRequest('Vai trò đang có người dùng, hãy chuyển họ sang vai trò khác trước');
    await tx.role.delete({ where: { id } });
    await recordAudit(tx, auth, { action: 'role.delete', entity: 'role', entityId: id, before: toRoleDetail(role) });
  });
}
