import type { EmployeeSummary, employeeQuerySchema, employeeSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertBranchMember, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { assertPositionsExist } from './position.service';

const employeeInclude = {
  employee: true,
  branches: { include: { branch: { select: { id: true, name: true } } } },
  positions: { include: { position: { select: { id: true, name: true } } } },
} satisfies Prisma.UserInclude;

const toEmployee = (user: Prisma.UserGetPayload<{ include: typeof employeeInclude }>): EmployeeSummary => ({
  id: user.id,
  fullName: user.fullName,
  phone: user.phone,
  branches: user.branches.map(({ branch }) => branch),
  positions: user.positions.map(({ position }) => position),
  employmentType: user.employee?.employmentType ?? 'PART_TIME',
  status: user.employee?.status ?? 'WORKING',
  hiredOn: user.employee?.hiredOn ?? null,
  contractEndsOn: user.employee?.contractEndsOn ?? null,
  emergencyContact: user.employee?.emergencyContact ?? null,
  note: user.employee?.note ?? null,
});

const inScope = (auth: AuthContext, branchId?: number): Prisma.UserWhereInput => ({
  branches: { some: { branchId: getBranchFilter(auth, branchId) } },
});

export const activeStaffWhere = (branchId: number) =>
  ({
    status: 'ACTIVE',
    branches: { some: { branchId } },
    OR: [{ employee: null }, { employee: { status: 'WORKING' } }],
  }) satisfies Prisma.UserWhereInput;

export async function listEmployees(auth: AuthContext, query: z.output<typeof employeeQuerySchema>) {
  const where: Prisma.UserWhereInput = {
    AND: [
      inScope(auth, query.branchId),
      query.positionId ? { positions: { some: { positionId: query.positionId } } } : {},
      query.search ? { OR: [{ fullName: { contains: query.search } }, { phone: { contains: query.search } }] } : {},
    ],
  };
  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, include: employeeInclude, orderBy: { fullName: 'asc' }, ...toPageArgs(query) }),
    prisma.user.count({ where }),
  ]);
  return toPaginated(users.map(toEmployee), total, query);
}

const findEmployee = async (db: DbClient, auth: AuthContext, id: number) => {
  const user = await db.user.findFirst({ where: { id, ...inScope(auth) }, include: employeeInclude });
  if (!user) throw notFound('Không tìm thấy nhân viên');
  return toEmployee(user);
};

export async function updateEmployee(
  auth: AuthContext,
  id: number,
  { positionIds, ...profile }: z.output<typeof employeeSchema>,
) {
  return prisma.$transaction(async (tx) => {
    const before = await findEmployee(tx, auth, id);
    await assertPositionsExist(tx, positionIds);
    await tx.employee.upsert({ where: { userId: id }, create: { ...profile, userId: id }, update: profile });
    await tx.employeePosition.deleteMany({ where: { userId: id } });
    await tx.employeePosition.createMany({
      data: [...new Set(positionIds)].map((positionId) => ({ userId: id, positionId })),
    });
    const after = await findEmployee(tx, auth, id);
    await recordAudit(tx, auth, { action: 'employee.update', entity: 'employee', entityId: id, before, after });
    return after;
  });
}

async function listActiveStaff(branchId: number, excludedUserId?: number) {
  const users = await prisma.user.findMany({
    where: { ...activeStaffWhere(branchId), id: { not: excludedUserId } },
    select: { id: true, fullName: true },
    orderBy: { fullName: 'asc' },
  });
  return users.map(({ id, fullName }) => ({ id, name: fullName }));
}

export function listCoworkers(auth: AuthContext, branchId: number) {
  assertBranchMember(auth, branchId);
  return listActiveStaff(branchId, auth.userId);
}

export function listAssignees(auth: AuthContext, branchId: number) {
  assertBranchAccess(auth, branchId);
  return listActiveStaff(branchId);
}
