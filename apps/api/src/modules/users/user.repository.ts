import type { UserSummary, userQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import type { AuthContext } from '../../lib/auth-context';
import { toPageArgs } from '../../lib/pagination';

const userInclude = {
  roles: { include: { role: { include: { permissions: { include: { permission: { select: { code: true } } } } } } } },
  branches: { include: { branch: { select: { id: true, name: true } } } },
} satisfies Prisma.UserInclude;

export type UserRecord = Prisma.UserGetPayload<{ include: typeof userInclude }>;

export const toUserSummary = (user: UserRecord): UserSummary => ({
  id: user.id,
  fullName: user.fullName,
  phone: user.phone,
  email: user.email,
  status: user.status,
  roles: user.roles.map(({ role }) => ({ id: role.id, name: role.name })),
  branches: user.branches.map(({ branch }) => branch),
  createdAt: user.createdAt.toISOString(),
});

export const findUser = (db: DbClient, id: number) => db.user.findUnique({ where: { id }, include: userInclude });

export function findUsers(auth: AuthContext, query: z.output<typeof userQuerySchema>) {
  const where: Prisma.UserWhereInput = {
    AND: [
      auth.hasAllBranches ? {} : { branches: { some: { branchId: { in: auth.branchIds } } } },
      query.branchId ? { branches: { some: { branchId: query.branchId } } } : {},
      query.roleId ? { roles: { some: { roleId: query.roleId } } } : {},
      query.search ? { OR: [{ fullName: { contains: query.search } }, { phone: { contains: query.search } }] } : {},
    ],
  };
  return Promise.all([
    prisma.user.findMany({ where, include: userInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.user.count({ where }),
  ]);
}
