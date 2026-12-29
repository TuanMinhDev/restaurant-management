import { type WorkforceReport, diffMinutes, getMonthRange, type monthlyReportQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { createScope, soldWhere } from './report.scope';

const MINUTES_PER_HOUR = 60;

export async function getWorkforceReport(
  auth: AuthContext,
  { branchId, month }: z.output<typeof monthlyReportQuerySchema>,
): Promise<WorkforceReport> {
  const branches = getBranchFilter(auth, branchId);
  const { from, to } = getMonthRange(month);
  const now = new Date();
  const sold = soldWhere(createScope(branches, from, to));
  const [assignments, sales, total] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: {
        shift: {
          date: { gte: from, lte: to },
          startsAt: { lte: now },
          schedule: { branchId: branches, status: 'PUBLISHED' },
        },
      },
      include: {
        user: { select: { id: true, fullName: true } },
        shift: { select: { endsAt: true, schedule: { select: { branch: { select: { id: true, name: true } } } } } },
        attendance: true,
        overtime: { where: { status: 'APPROVED' }, select: { minutes: true } },
      },
    }),
    prisma.order.groupBy({ by: ['createdById', 'branchId'], where: sold, _sum: { total: true }, _count: true }),
    prisma.order.aggregate({ where: sold, _sum: { total: true }, _count: true }),
  ]);
  const groups = Map.groupBy(assignments, ({ user, shift }) => `${user.id}:${shift.schedule.branch.id}`);
  const employees = [...groups.values()].map((items) => {
    const { user, shift } = items[0]!;
    const { branch } = shift.schedule;
    const sale = sales.find((row) => row.createdById === user.id && row.branchId === branch.id);
    return {
      employee: { id: user.id, name: user.fullName },
      branchName: branch.name,
      shifts: items.length,
      workedMinutes: items.reduce((sum, { attendance }) => sum + (attendance?.workedMinutes ?? 0), 0),
      lateCount: items.filter(({ attendance }) => (attendance?.lateMinutes ?? 0) > 0).length,
      missingCount: items.filter((item) => !item.attendance?.checkInAt && diffMinutes(item.shift.endsAt, now) > 0)
        .length,
      overtimeMinutes: items.reduce(
        (sum, { overtime }) => sum + overtime.reduce((minutes, request) => minutes + request.minutes, 0),
        0,
      ),
      orders: sale?._count ?? 0,
      revenue: sale?._sum.total ?? 0,
    };
  });
  const workedMinutes = employees.reduce((sum, row) => sum + row.workedMinutes, 0);
  const shifts = employees.reduce((sum, row) => sum + row.shifts, 0);
  const missing = employees.reduce((sum, row) => sum + row.missingCount, 0);
  const late = employees.reduce((sum, row) => sum + row.lateCount, 0);
  const perHour = (value: number) => (workedMinutes ? (value * MINUTES_PER_HOUR) / workedMinutes : 0);
  return {
    workedMinutes,
    revenuePerHour: Math.round(perHour(total._sum.total ?? 0)),
    ordersPerHour: Math.round(perHour(total._count) * 10) / 10,
    attendanceRate: shifts ? (shifts - missing) / shifts : null,
    punctualRate: shifts > missing ? (shifts - missing - late) / (shifts - missing) : null,
    employees: employees.sort((left, right) => right.workedMinutes - left.workedMinutes),
  };
}
