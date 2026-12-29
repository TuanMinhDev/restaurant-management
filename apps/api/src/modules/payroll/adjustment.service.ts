import {
  ADJUSTMENT_KIND_LABELS,
  PERMISSIONS,
  type PayrollAdjustment,
  type adjustmentQuerySchema,
  type adjustmentSchema,
  formatCurrency,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, invalidField, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertBranchMember,
  assertCanReview,
  assertPermission,
  getBranchFilter,
} from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import { assertPayrollEditable } from './payroll.guard';

const adjustmentInclude = {
  user: personSelect,
  createdBy: personSelect,
  branch: { select: { id: true, name: true } },
} satisfies Prisma.PayrollAdjustmentInclude;

const toAdjustment = (
  adjustment: Prisma.PayrollAdjustmentGetPayload<{ include: typeof adjustmentInclude }>,
): PayrollAdjustment => ({
  id: adjustment.id,
  employee: toPerson(adjustment.user),
  branch: adjustment.branch,
  month: adjustment.month,
  kind: adjustment.kind,
  amount: adjustment.amount,
  reason: adjustment.reason,
  status: adjustment.status,
  createdBy: toPerson(adjustment.createdBy),
  reviewNote: adjustment.reviewNote,
  createdAt: adjustment.createdAt.toISOString(),
});

export async function listAdjustments(auth: AuthContext, query: z.output<typeof adjustmentQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.PAYROLL_MANAGE);
  const where: Prisma.PayrollAdjustmentWhereInput = {
    ...(query.scope === 'mine' ? { userId: auth.userId } : { branchId: getBranchFilter(auth, query.branchId) }),
    month: query.month,
    status: query.status,
  };
  const [adjustments, total] = await Promise.all([
    prisma.payrollAdjustment.findMany({
      where,
      include: adjustmentInclude,
      orderBy: { id: 'desc' },
      ...toPageArgs(query),
    }),
    prisma.payrollAdjustment.count({ where }),
  ]);
  return toPaginated(adjustments.map(toAdjustment), total, query);
}

export async function createAdjustment(auth: AuthContext, input: z.output<typeof adjustmentSchema>) {
  const userId = input.userId ?? auth.userId;
  const isOwn = userId === auth.userId;
  if (isOwn) {
    assertBranchMember(auth, input.branchId);
    if (input.kind !== 'ADVANCE' && input.kind !== 'REIMBURSEMENT') {
      throw forbidden('Bạn chỉ tự gửi được yêu cầu tạm ứng hoặc hoàn chi phí');
    }
  } else {
    assertPermission(auth, PERMISSIONS.PAYROLL_MANAGE);
    assertBranchAccess(auth, input.branchId);
    const member = await prisma.branchMember.count({ where: { branchId: input.branchId, userId } });
    if (!member) throw invalidField('userId', 'Nhân viên không thuộc chi nhánh này');
  }
  const adjustment = await prisma.$transaction(async (tx) => {
    await assertPayrollEditable(tx, input);
    return tx.payrollAdjustment.create({
      data: { ...input, userId, createdById: auth.userId },
      include: adjustmentInclude,
    });
  });
  const reviewers = await findApproverIds(prisma, input.branchId, PERMISSIONS.PAYROLL_MANAGE);
  await notify({
    userIds: reviewers.filter((id) => id !== auth.userId),
    title: `${ADJUSTMENT_KIND_LABELS[input.kind]} chờ duyệt`,
    body: `${adjustment.user.fullName}, ${formatCurrency(input.amount)}`,
    link: '/dashboard/payroll?tab=adjustments',
  });
  return { id: adjustment.id };
}

export async function cancelAdjustment(auth: AuthContext, id: number) {
  const { count } = await prisma.payrollAdjustment.updateMany({
    where: { id, createdById: auth.userId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Khoản này đã được xử lý, không thể hủy');
}

export async function reviewAdjustment(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const adjustment = await prisma.payrollAdjustment.findUnique({ where: { id } });
  if (!adjustment) throw notFound('Không tìm thấy khoản này');
  assertBranchAccess(auth, adjustment.branchId);
  assertCanReview(auth, adjustment.createdById);
  assertCanReview(auth, adjustment.userId);
  await prisma.$transaction(async (tx) => {
    await assertPayrollEditable(tx, adjustment);
    const { count } = await tx.payrollAdjustment.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    if (count === 0) throw conflict('Khoản này đã được xử lý');
    const { userId, kind, amount, month } = adjustment;
    await recordAudit(tx, auth, {
      action: isApproved ? 'payroll_adjustment.approve' : 'payroll_adjustment.reject',
      entity: 'payroll_adjustment',
      entityId: id,
      after: { userId, kind, amount, month, note },
    });
  });
  const isVisibleToOwner = isApproved || adjustment.createdById === adjustment.userId;
  await notify({
    userIds: [adjustment.createdById, ...(isVisibleToOwner ? [adjustment.userId] : [])].filter(
      (userId) => userId !== auth.userId,
    ),
    title: `${ADJUSTMENT_KIND_LABELS[adjustment.kind]} ${isApproved ? 'được duyệt' : 'bị từ chối'}`,
    body: note ?? `${formatCurrency(adjustment.amount)}, tháng ${adjustment.month}`,
    link: '/dashboard/my-work?tab=salary',
  });
}
