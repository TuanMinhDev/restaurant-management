import { type PermissionCode, ROLES } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';

export const findUserByPhone = (phone: string) => prisma.user.findUnique({ where: { phone } });

export const findPasswordHash = (id: number) =>
  prisma.user.findUniqueOrThrow({ where: { id }, select: { passwordHash: true } });

export const findProfile = (id: number) =>
  prisma.user.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
      customerProfile: { select: { gender: true, birthday: true } },
      branches: { select: { branch: { select: { id: true, name: true } } } },
    },
  });

export const findBranchUserIds = async (db: DbClient, branchId: number, permission: PermissionCode) => {
  const users = await db.user.findMany({
    where: {
      status: 'ACTIVE',
      branches: { some: { branchId } },
      roles: { some: { role: { permissions: { some: { permission: { code: permission } } } } } },
    },
    select: { id: true },
  });
  return users.map(({ id }) => id);
};

export const findApproverIds = async (db: DbClient, branchId: number, permission: PermissionCode) => {
  const [members, admins] = await Promise.all([
    findBranchUserIds(db, branchId, permission),
    db.user.findMany({
      where: { status: 'ACTIVE', roles: { some: { role: { code: ROLES.ADMIN } } } },
      select: { id: true },
    }),
  ]);
  return [...new Set([...members, ...admins.map(({ id }) => id)])];
};
