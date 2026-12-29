import {
  type MyTimesheet,
  type Timesheet,
  type TimesheetTotals,
  getMonthRange,
  type timesheetQuerySchema,
  type unlockTimesheetSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { conflict } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { toAttendanceTimes } from '../attendance/attendance.repository';
import { recordAudit } from '../audit/audit.service';
import { countPendingOvertime } from '../overtime/overtime.service';
import { assertPayrollEditable } from '../payroll/payroll.guard';
import { assignmentInclude, toMyShift } from '../scheduling/shift.mapper';
import { calculateBranchEntries, sumTimesheet } from './timesheet.calculator';

type TimesheetKey = z.output<typeof timesheetQuerySchema>;

const inMonth = ({ branchId, month }: TimesheetKey) => {
  const { from, to } = getMonthRange(month);
  return { date: { gte: from, lte: to }, schedule: { branchId, status: 'PUBLISHED' as const } };
};

const countPendingRequests = (db: DbClient, key: TimesheetKey) =>
  db.attendanceRequest.count({ where: { status: 'PENDING', assignment: { shift: inMonth(key) } } });

const toTotals = (entry: TimesheetTotals): TimesheetTotals => ({
  scheduledShifts: entry.scheduledShifts,
  workedShifts: entry.workedShifts,
  workedMinutes: entry.workedMinutes,
  lateCount: entry.lateCount,
  earlyCount: entry.earlyCount,
  missingCount: entry.missingCount,
  leaveDays: entry.leaveDays,
});

export async function getTimesheet(auth: AuthContext, key: TimesheetKey): Promise<Timesheet> {
  assertBranchAccess(auth, key.branchId);
  const [timesheet, pendingRequests] = await Promise.all([
    prisma.timesheet.findUnique({
      where: { branchId_month: key },
      include: {
        lockedBy: { select: { fullName: true } },
        entries: { include: { user: { select: { fullName: true } } }, orderBy: { user: { fullName: 'asc' } } },
      },
    }),
    countPendingRequests(prisma, key),
  ]);
  if (timesheet?.status === 'LOCKED') {
    return {
      isLocked: true,
      lockedAt: timesheet.lockedAt?.toISOString() ?? null,
      lockedBy: timesheet.lockedBy?.fullName ?? null,
      pendingRequests,
      entries: timesheet.entries.map(({ userId, user, ...entry }) => ({
        employee: { id: userId, name: user.fullName },
        ...toTotals(entry),
      })),
    };
  }
  return {
    isLocked: false,
    lockedAt: null,
    lockedBy: null,
    pendingRequests,
    entries: await calculateBranchEntries(prisma, key.branchId, key.month),
  };
}

export async function lockTimesheet(auth: AuthContext, key: TimesheetKey) {
  assertBranchAccess(auth, key.branchId);
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      INSERT INTO timesheets (branch_id, month, updated_at) VALUES (${key.branchId}, ${key.month}, NOW(3))
      ON DUPLICATE KEY UPDATE updated_at = NOW(3)`;
    const timesheet = await tx.timesheet.findUniqueOrThrow({ where: { branchId_month: key } });
    if (timesheet.status === 'LOCKED') throw conflict('Bảng công đã được chốt');
    if (new Date() <= new Date(`${getMonthRange(key.month).to}T23:59:59+07:00`)) {
      throw conflict('Chỉ chốt được bảng công khi tháng đã kết thúc');
    }
    if (await tx.shift.count({ where: { ...inMonth(key), endsAt: { gt: new Date() } } })) {
      throw conflict('Còn ca chưa kết thúc trong tháng');
    }
    const pending = await countPendingRequests(tx, key);
    if (pending) throw conflict(`Còn ${pending} yêu cầu chấm công chưa duyệt`);
    const pendingOvertime = await countPendingOvertime(tx, key.branchId, key.month);
    if (pendingOvertime) throw conflict(`Còn ${pendingOvertime} yêu cầu làm thêm chưa duyệt`);

    const entries = await calculateBranchEntries(tx, key.branchId, key.month);
    await tx.timesheetEntry.createMany({
      data: entries.map(({ employee, ...totals }) => ({ ...totals, userId: employee.id, timesheetId: timesheet.id })),
    });
    await tx.timesheet.update({
      where: { id: timesheet.id },
      data: { status: 'LOCKED', lockedAt: new Date(), lockedById: auth.userId },
    });
    await recordAudit(tx, auth, {
      action: 'timesheet.lock',
      entity: 'timesheet',
      entityId: timesheet.id,
      after: { ...key, employees: entries.length },
    });
  });
}

export async function unlockTimesheet(auth: AuthContext, { reason, ...key }: z.output<typeof unlockTimesheetSchema>) {
  assertBranchAccess(auth, key.branchId);
  await prisma.$transaction(async (tx) => {
    await assertPayrollEditable(tx, key);
    const { count } = await tx.timesheet.updateMany({
      where: { ...key, status: 'LOCKED' },
      data: { status: 'OPEN', lockedAt: null, lockedById: null },
    });
    if (count === 0) throw conflict('Bảng công chưa được chốt');
    const { id } = await tx.timesheet.findUniqueOrThrow({ where: { branchId_month: key } });
    const before = await tx.timesheetEntry.findMany({ where: { timesheetId: id } });
    await tx.timesheetEntry.deleteMany({ where: { timesheetId: id } });
    await recordAudit(tx, auth, {
      action: 'timesheet.unlock',
      entity: 'timesheet',
      entityId: id,
      before,
      after: { reason },
    });
  });
}

export async function getMyTimesheet(auth: AuthContext, month: string): Promise<MyTimesheet> {
  const { from, to } = getMonthRange(month);
  const [assignments, leaves, locked] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { userId: auth.userId, shift: { date: { gte: from, lte: to }, schedule: { status: 'PUBLISHED' } } },
      include: { ...assignmentInclude, attendance: true },
      orderBy: { shift: { startsAt: 'desc' } },
    }),
    prisma.leaveRequest.findMany({
      where: { userId: auth.userId, status: 'APPROVED', startDate: { lte: to }, endDate: { gte: from } },
    }),
    prisma.timesheet.findMany({
      where: { month, status: 'LOCKED' },
      include: { entries: { where: { userId: auth.userId } } },
    }),
  ]);
  const branches = new Map(assignments.map(({ shift }) => [shift.schedule.branch.id, shift.schedule.branch]));
  const now = new Date();
  return {
    branches: [...branches.values()].map((branch) => {
      const entry = locked.find(({ branchId }) => branchId === branch.id)?.entries[0];
      const inBranch = assignments.filter(({ shift }) => shift.schedule.branchId === branch.id);
      return {
        branch,
        isLocked: Boolean(entry),
        totals: entry ? toTotals(entry) : sumTimesheet(inBranch, leaves, month),
      };
    }),
    days: assignments.map((assignment) => ({
      shift: toMyShift(assignment),
      attendance: toAttendanceTimes(assignment.attendance),
      isEnded: assignment.shift.endsAt < now,
      isLocked: locked.some(({ branchId }) => branchId === assignment.shift.schedule.branchId),
    })),
  };
}
