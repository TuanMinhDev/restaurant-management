import type { EmployeeSalary, SalaryProfile, salaryProfileSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';

const profileInclude = {
  branch: { select: { id: true, name: true } },
  createdBy: { select: { fullName: true } },
  allowances: { select: { name: true, kind: true, amount: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.SalaryProfileInclude;

const toProfile = (profile: Prisma.SalaryProfileGetPayload<{ include: typeof profileInclude }>): SalaryProfile => ({
  branch: profile.branch,
  effectiveFrom: profile.effectiveFrom,
  payType: profile.payType,
  baseRate: profile.baseRate,
  standardShifts: profile.standardShifts,
  overtimePercent: profile.overtimePercent,
  allowances: profile.allowances,
  createdBy: profile.createdBy.fullName,
});

export async function listSalaries(auth: AuthContext, branchId: number): Promise<EmployeeSalary[]> {
  assertBranchAccess(auth, branchId);
  const users = await prisma.user.findMany({
    where: { branches: { some: { branchId } } },
    include: {
      positions: { include: { position: { select: { name: true } } } },
      salaryProfiles: { include: profileInclude, orderBy: { effectiveFrom: 'desc' } },
    },
    orderBy: { fullName: 'asc' },
  });
  return users.map(({ id, fullName, positions, salaryProfiles }) => ({
    employee: { id, name: fullName },
    positions: positions.map(({ position }) => position.name),
    canEdit: auth.hasAllBranches || id !== auth.userId,
    profiles: salaryProfiles.map(toProfile),
  }));
}

export async function saveSalary(
  auth: AuthContext,
  userId: number,
  { allowances, ...input }: z.output<typeof salaryProfileSchema>,
) {
  assertBranchAccess(auth, input.branchId);
  if (!auth.hasAllBranches && userId === auth.userId) throw forbidden('Bạn không thể tự đổi lương của mình');
  await prisma.$transaction(async (tx) => {
    const member = await tx.branchMember.findUnique({
      where: { branchId_userId: { branchId: input.branchId, userId } },
    });
    if (!member) throw notFound('Nhân viên không thuộc chi nhánh này');
    const paid = await tx.payslip.findFirst({
      where: { userId, payroll: { status: { not: 'DRAFT' }, month: { gte: input.effectiveFrom } } },
      include: { payroll: { select: { month: true } } },
    });
    if (paid) throw conflict(`Lương tháng ${paid.payroll.month} đã gửi duyệt, hãy chọn tháng áp dụng sau đó`);
    const key = { userId_effectiveFrom: { userId, effectiveFrom: input.effectiveFrom } };
    const before = await tx.salaryProfile.findUnique({ where: key, include: profileInclude });
    if (before) await tx.salaryProfile.delete({ where: key });
    const after = await tx.salaryProfile.create({
      data: { ...input, userId, createdById: auth.userId, allowances: { create: allowances } },
      include: profileInclude,
    });
    await recordAudit(tx, auth, {
      action: 'salary.update',
      entity: 'salary',
      entityId: userId,
      before: before ? toProfile(before) : undefined,
      after: toProfile(after),
    });
  });
}

export async function findSalaryProfiles(db: DbClient, userIds: number[], month: string) {
  const profiles = await db.salaryProfile.findMany({
    where: { userId: { in: userIds }, effectiveFrom: { lte: month } },
    include: { allowances: true },
    orderBy: { effectiveFrom: 'asc' },
  });
  return new Map(profiles.map((profile) => [profile.userId, profile]));
}
