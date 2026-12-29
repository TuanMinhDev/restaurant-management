import {
  ADJUSTMENT_KIND_LABELS,
  NEGATIVE_ADJUSTMENTS,
  type PayslipLine,
  calculatePay,
  countDaysWithin,
  getKpiBonus,
  getMonthRange,
} from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';
import { overtimeScope } from '../overtime/overtime.service';
import type { PayrollKey } from './payroll.guard';
import { findSalaryProfiles } from './salary.service';

const sumBy = <T>(rows: T[], getValue: (row: T) => number) => rows.reduce((sum, row) => sum + getValue(row), 0);

async function loadPayrollSources(db: DbClient, { branchId, month }: PayrollKey) {
  const { from, to } = getMonthRange(month);
  const [timesheet, overtime, adjustments, reviews] = await Promise.all([
    db.timesheet.findUnique({ where: { branchId_month: { branchId, month } }, include: { entries: true } }),
    db.overtimeRequest.findMany({ where: { ...overtimeScope(branchId, month), status: 'APPROVED' } }),
    db.payrollAdjustment.findMany({ where: { branchId, month, status: 'APPROVED' }, orderBy: { id: 'asc' } }),
    db.kpiReview.findMany({ where: { branchId, month, status: 'LOCKED' } }),
  ]);
  if (timesheet?.status !== 'LOCKED') throw conflict('Hãy chốt bảng công của tháng trước khi tính lương');
  const entries = timesheet.entries.filter(({ scheduledShifts, leaveDays }) => scheduledShifts > 0 || leaveDays > 0);
  const userIds = [...new Set([...entries, ...adjustments].map(({ userId }) => userId))];
  const [users, profiles, leaves] = await Promise.all([
    db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, fullName: true } }),
    findSalaryProfiles(db, userIds, month),
    db.leaveRequest.findMany({
      where: {
        userId: { in: userIds },
        type: 'ANNUAL',
        status: 'APPROVED',
        startDate: { lte: to },
        endDate: { gte: from },
      },
    }),
  ]);
  return { entries, overtime, adjustments, reviews, users, profiles, leaves, from, to };
}

export async function buildPayslips(db: DbClient, key: PayrollKey) {
  const { entries, overtime, adjustments, reviews, users, profiles, leaves, from, to } = await loadPayrollSources(
    db,
    key,
  );
  const missing = users.filter(({ id }) => !profiles.has(id) && entries.some(({ userId }) => userId === id));
  if (missing.length) {
    throw conflict(`Chưa khai mức lương cho ${missing.map(({ fullName }) => fullName).join(', ')}`, 'SALARY_MISSING');
  }
  return users.map(({ id: userId }) => {
    const isMine = (row: { userId: number }) => row.userId === userId;
    const profile = profiles.get(userId);
    const isPayingBranch = profile?.branchId === key.branchId;
    const entry = entries.find(isMine);
    const review = reviews.find(isMine);
    const own = adjustments.filter(isMine);
    const workedShifts = entry?.workedShifts ?? 0;
    const workedMinutes = entry?.workedMinutes ?? 0;
    const overtimeMinutes = sumBy(overtime.filter(isMine), ({ minutes }) => minutes);
    const paidLeaveDays =
      profile?.payType === 'MONTHLY' && isPayingBranch
        ? sumBy(leaves.filter(isMine), (leave) => countDaysWithin(leave.startDate, leave.endDate, from, to))
        : 0;
    const pay = profile
      ? calculatePay({
          payType: profile.payType,
          baseRate: profile.baseRate,
          standardShifts: profile.standardShifts,
          overtimePercent: profile.overtimePercent,
          workedShifts,
          workedMinutes,
          paidLeaveDays,
          overtimeMinutes,
        })
      : { basePay: 0, overtimePay: 0 };
    const allowances: PayslipLine[] = (profile?.allowances ?? [])
      .map(({ name, kind, amount }) => ({
        label: name,
        amount: kind === 'PER_SHIFT' ? amount * workedShifts : isPayingBranch && workedShifts > 0 ? amount : 0,
      }))
      .filter(({ amount }) => amount > 0);
    const kpiBonus = review ? getKpiBonus(review.score === null ? null : Number(review.score), review.bonusAmount) : 0;
    const allowancePay = sumBy(allowances, ({ amount }) => amount);
    const isNegative = ({ kind }: { kind: (typeof own)[number]['kind'] }) => NEGATIVE_ADJUSTMENTS.includes(kind);
    const additions = sumBy(
      own.filter((item) => !isNegative(item)),
      ({ amount }) => amount,
    );
    const deductions = sumBy(own.filter(isNegative), ({ amount }) => amount);
    const lines: PayslipLine[] = [
      ...allowances,
      ...own.map((item) => ({
        label: `${ADJUSTMENT_KIND_LABELS[item.kind]}: ${item.reason}`,
        amount: isNegative(item) ? -item.amount : item.amount,
      })),
    ];
    return {
      userId,
      payType: profile?.payType ?? null,
      baseRate: profile?.baseRate ?? 0,
      workedShifts,
      workedMinutes,
      paidLeaveDays,
      overtimeMinutes,
      ...pay,
      allowancePay,
      kpiBonus,
      additions,
      deductions,
      netPay: pay.basePay + pay.overtimePay + allowancePay + kpiBonus + additions - deductions,
      lines: lines as unknown as Prisma.InputJsonValue,
    };
  });
}
