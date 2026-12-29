import { type TimesheetTotals, countDaysWithin, getMonthRange } from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import type { AttendanceRecord } from '../../generated/prisma/client';

interface WorkedShift {
  attendance: AttendanceRecord | null;
  shift: { endsAt: Date };
}

interface LeavePeriod {
  startDate: string;
  endDate: string;
}

export function sumTimesheet(assignments: WorkedShift[], leaves: LeavePeriod[], month: string): TimesheetTotals {
  const now = new Date();
  const { from, to } = getMonthRange(month);
  const isComplete = ({ attendance }: WorkedShift) => Boolean(attendance?.checkInAt && attendance.checkOutAt);
  return {
    scheduledShifts: assignments.length,
    workedShifts: assignments.filter(isComplete).length,
    workedMinutes: assignments.reduce((sum, { attendance }) => sum + (attendance?.workedMinutes ?? 0), 0),
    lateCount: assignments.filter(({ attendance }) => attendance && attendance.lateMinutes > 0).length,
    earlyCount: assignments.filter(({ attendance }) => attendance && attendance.earlyMinutes > 0).length,
    missingCount: assignments.filter((item) => item.shift.endsAt < now && !isComplete(item)).length,
    leaveDays: leaves.reduce((sum, { startDate, endDate }) => sum + countDaysWithin(startDate, endDate, from, to), 0),
  };
}

export async function calculateBranchEntries(db: DbClient, branchId: number, month: string) {
  const { from, to } = getMonthRange(month);
  const assignmentScope = {
    shift: { date: { gte: from, lte: to }, schedule: { branchId, status: 'PUBLISHED' as const } },
  };
  const leaveScope = { status: 'APPROVED' as const, startDate: { lte: to }, endDate: { gte: from } };
  const users = await db.user.findMany({
    where: {
      OR: [
        { assignments: { some: assignmentScope } },
        { branches: { some: { branchId } }, leaveRequests: { some: leaveScope } },
      ],
    },
    select: {
      id: true,
      fullName: true,
      assignments: { where: assignmentScope, include: { attendance: true, shift: { select: { endsAt: true } } } },
      leaveRequests: { where: leaveScope, select: { startDate: true, endDate: true } },
    },
    orderBy: { fullName: 'asc' },
  });
  return users.map(({ id, fullName, assignments, leaveRequests }) => ({
    employee: { id, name: fullName },
    ...sumTimesheet(assignments, leaveRequests, month),
  }));
}
