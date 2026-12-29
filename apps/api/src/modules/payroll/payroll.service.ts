import {
  PERMISSIONS,
  type Payroll,
  type PayrollPeriod,
  type Payslip,
  type PayslipLine,
  formatCurrency,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { PayrollStatus, Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertCanReview } from '../../lib/auth-context';
import { personSelect, toPerson } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import { type PayrollKey, assertPayrollEditable } from './payroll.guard';
import { buildPayslips } from './payslip.builder';

const LINK = '/dashboard/payroll?tab=periods';
const MY_LINK = '/dashboard/my-work?tab=salary';
const RECENT_LIMIT = 12;

const payslipInclude = {
  user: personSelect,
  payroll: { include: { branch: { select: { id: true, name: true } } } },
} satisfies Prisma.PayslipInclude;

const payrollInclude = {
  createdBy: personSelect,
  approvedBy: { select: { fullName: true } },
  payslips: { include: payslipInclude, orderBy: { user: { fullName: 'asc' } } },
} satisfies Prisma.PayrollInclude;

const toPayslip = ({
  user,
  payroll,
  userId: _userId,
  payrollId: _payrollId,
  lines,
  acknowledgedAt,
  ...slip
}: Prisma.PayslipGetPayload<{ include: typeof payslipInclude }>): Payslip => ({
  ...slip,
  employee: toPerson(user),
  branch: payroll.branch,
  month: payroll.month,
  lines: lines as unknown as PayslipLine[],
  paidAt: payroll.paidAt?.toISOString() ?? null,
  acknowledgedAt: acknowledgedAt?.toISOString() ?? null,
});

const toPayroll = (payroll: Prisma.PayrollGetPayload<{ include: typeof payrollInclude }>): Payroll => ({
  id: payroll.id,
  status: payroll.status,
  total: payroll.total,
  note: payroll.note,
  createdBy: toPerson(payroll.createdBy),
  approvedBy: payroll.approvedBy?.fullName ?? null,
  calculatedAt: payroll.calculatedAt.toISOString(),
  approvedAt: payroll.approvedAt?.toISOString() ?? null,
  paidAt: payroll.paidAt?.toISOString() ?? null,
  payslips: payroll.payslips.map(toPayslip),
});

const countPendingAdjustments = (db: DbClient, key: PayrollKey) =>
  db.payrollAdjustment.count({ where: { ...key, status: 'PENDING' } });

export async function getPeriod(auth: AuthContext, key: PayrollKey): Promise<PayrollPeriod> {
  assertBranchAccess(auth, key.branchId);
  const [timesheet, pendingAdjustments, payroll] = await Promise.all([
    prisma.timesheet.findUnique({ where: { branchId_month: key } }),
    countPendingAdjustments(prisma, key),
    prisma.payroll.findUnique({ where: { branchId_month: key }, include: payrollInclude }),
  ]);
  return {
    isTimesheetLocked: timesheet?.status === 'LOCKED',
    pendingAdjustments,
    payroll: payroll && toPayroll(payroll),
  };
}

async function recalculate(tx: DbClient, auth: AuthContext, key: PayrollKey) {
  await assertPayrollEditable(tx, key);
  const pending = await countPendingAdjustments(tx, key);
  if (pending) throw conflict(`Còn ${pending} khoản cộng trừ chưa duyệt`);
  const payslips = await buildPayslips(tx, key);
  if (payslips.length === 0) throw conflict('Tháng này không có công để tính lương');
  const data = {
    createdById: auth.userId,
    calculatedAt: new Date(),
    note: null,
    total: payslips.reduce((sum, { netPay }) => sum + netPay, 0),
  };
  const payroll = await tx.payroll.upsert({
    where: { branchId_month: key },
    create: { ...key, ...data },
    update: data,
  });
  await tx.payslip.deleteMany({ where: { payrollId: payroll.id } });
  await tx.payslip.createMany({ data: payslips.map((slip) => ({ ...slip, payrollId: payroll.id })) });
  return { payroll, payslips };
}

export async function calculatePayroll(auth: AuthContext, key: PayrollKey) {
  assertBranchAccess(auth, key.branchId);
  await prisma.$transaction((tx) => recalculate(tx, auth, key));
}

export async function submitPayroll(auth: AuthContext, key: PayrollKey) {
  assertBranchAccess(auth, key.branchId);
  const total = await prisma.$transaction(async (tx) => {
    const { payroll, payslips } = await recalculate(tx, auth, key);
    const negative = payslips.filter(({ netPay }) => netPay < 0).length;
    if (negative) throw conflict(`Có ${negative} phiếu lương âm, hãy chuyển bớt khoản trừ sang tháng sau`);
    await tx.payroll.update({ where: { id: payroll.id }, data: { status: 'PENDING' } });
    await recordAudit(tx, auth, {
      action: 'payroll.submit',
      entity: 'payroll',
      entityId: payroll.id,
      after: { ...key, total: payroll.total, employees: payslips.length },
    });
    return payroll.total;
  });
  const approvers = await findApproverIds(prisma, key.branchId, PERMISSIONS.PAYROLL_APPROVE);
  await notify({
    userIds: approvers.filter((id) => id !== auth.userId),
    title: 'Bảng lương chờ duyệt',
    body: `Tháng ${key.month}, tổng ${formatCurrency(total)}`,
    link: LINK,
  });
}

async function movePayroll(
  tx: DbClient,
  auth: AuthContext,
  id: number,
  { from, action, data }: { from: PayrollStatus; action: string; data: Prisma.PayrollUncheckedUpdateManyInput },
) {
  const { count } = await tx.payroll.updateMany({ where: { id, status: from }, data });
  if (count === 0) throw conflict('Bảng lương đã đổi trạng thái, hãy tải lại', 'PAYROLL_CHANGED');
  await recordAudit(tx, auth, {
    action,
    entity: 'payroll',
    entityId: id,
    before: { status: from },
    after: { status: data.status, note: data.note },
  });
}

async function findPayroll(auth: AuthContext, id: number) {
  const payroll = await prisma.payroll.findUnique({
    where: { id },
    include: { payslips: { select: { userId: true } } },
  });
  if (!payroll) throw notFound('Không tìm thấy bảng lương');
  assertBranchAccess(auth, payroll.branchId);
  return payroll;
}

export async function reviewPayroll(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const payroll = await findPayroll(auth, id);
  assertCanReview(auth, payroll.createdById);
  await prisma.$transaction((tx) =>
    movePayroll(tx, auth, id, {
      from: 'PENDING',
      action: isApproved ? 'payroll.approve' : 'payroll.reject',
      data: isApproved
        ? { status: 'APPROVED', approvedById: auth.userId, approvedAt: new Date(), note }
        : { status: 'DRAFT', note },
    }),
  );
  await notify({
    userIds: [payroll.createdById].filter((userId) => userId !== auth.userId),
    title: isApproved ? 'Bảng lương đã được duyệt' : 'Bảng lương bị trả lại',
    body: note ?? `Tháng ${payroll.month}`,
    link: LINK,
  });
}

export async function payPayroll(auth: AuthContext, id: number) {
  const payroll = await findPayroll(auth, id);
  await prisma.$transaction((tx) =>
    movePayroll(tx, auth, id, {
      from: 'APPROVED',
      action: 'payroll.pay',
      data: { status: 'PAID', paidAt: new Date() },
    }),
  );
  await notify({
    userIds: payroll.payslips.map(({ userId }) => userId),
    title: `Lương tháng ${payroll.month} đã được trả`,
    body: 'Xem phiếu lương và xác nhận đã nhận',
    link: MY_LINK,
  });
}

const visibleToOwner = (auth: AuthContext) =>
  ({ userId: auth.userId, payroll: { status: { in: ['APPROVED', 'PAID'] } } }) satisfies Prisma.PayslipWhereInput;

export async function listMyPayslips(auth: AuthContext) {
  const payslips = await prisma.payslip.findMany({
    where: visibleToOwner(auth),
    include: payslipInclude,
    orderBy: [{ payroll: { month: 'desc' } }, { id: 'desc' }],
    take: RECENT_LIMIT,
  });
  return payslips.map(toPayslip);
}

export async function acknowledgePayslip(auth: AuthContext, id: number) {
  const { count } = await prisma.payslip.updateMany({
    where: { id, userId: auth.userId, payroll: { status: 'PAID' }, acknowledgedAt: null },
    data: { acknowledgedAt: new Date() },
  });
  if (count === 0) throw conflict('Phiếu lương chưa được trả hoặc bạn đã xác nhận');
}
