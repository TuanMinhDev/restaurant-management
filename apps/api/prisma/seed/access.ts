import { ALL_PERMISSIONS, DEFAULT_ROLES, ROLES } from '@restaurant/shared';
import type { DbClient } from '../../src/config/database';

export async function seedAccess(db: DbClient) {
  await db.permission.createMany({ data: ALL_PERMISSIONS.map((code) => ({ code })), skipDuplicates: true });
  const permissions = await db.permission.findMany();
  const idByCode = new Map(permissions.map(({ id, code }) => [code, id]));

  for (const { code, name, description, permissions: codes } of DEFAULT_ROLES) {
    const existing = await db.role.findUnique({ where: { code } });
    if (existing && code !== ROLES.ADMIN) continue;
    const role = existing ?? (await db.role.create({ data: { code, name, description, isSystem: true } }));
    await db.rolePermission.createMany({
      data: codes.map((permission) => ({ roleId: role.id, permissionId: idByCode.get(permission)! })),
      skipDuplicates: true,
    });
  }
}
