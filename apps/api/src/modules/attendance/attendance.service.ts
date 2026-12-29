import {
  type AttendanceEntry,
  CHECK_OUT_GRACE_HOURS,
  type TodayShift,
  addDays,
  type attendanceQuerySchema,
  getStoreDate,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { isIpAllowed } from '../../lib/network';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { toMyShift } from '../scheduling/shift.mapper';
import { assertMonthOpen } from '../timesheets/timesheet.guard';
import {
  type AttendanceAssignment,
  attendanceInclude,
  findNetworks,
  findPolicy,
  lockAssignment,
  saveAttendance,
  toAttendanceTimes,
} from './attendance.repository';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

export type AttendanceAction = 'CHECK_IN' | 'CHECK_OUT';

interface AttendanceWindow {
  opensAt: Date;
  canCheckIn: boolean;
  canCheckOut: boolean;
}

function getWindow(assignment: AttendanceAssignment, earlyCheckInMinutes: number): AttendanceWindow {
  const { shift, attendance, requests } = assignment;
  const now = new Date();
  const opensAt = new Date(shift.startsAt.getTime() - earlyCheckInMinutes * MINUTE_MS);
  const closesAt = new Date(shift.endsAt.getTime() + CHECK_OUT_GRACE_HOURS * HOUR_MS);
  const isPending = (kind: AttendanceAction) => requests.some((request) => request.kind === kind);
  const hasCheckedIn = Boolean(attendance?.checkInAt) || isPending('CHECK_IN');
  const hasCheckedOut = Boolean(attendance?.checkOutAt) || isPending('CHECK_OUT');
  return {
    opensAt,
    canCheckIn: !hasCheckedIn && !hasCheckedOut && now >= opensAt && now < shift.endsAt,
    canCheckOut: hasCheckedIn && !hasCheckedOut && now >= opensAt && now <= closesAt,
  };
}

export async function assertActionAllowed(assignment: AttendanceAssignment, action: AttendanceAction) {
  const { earlyCheckInMinutes } = await findPolicy(prisma, assignment.shift.schedule.branchId);
  const { canCheckIn, canCheckOut } = getWindow(assignment, earlyCheckInMinutes);
  if (action === 'CHECK_IN' ? canCheckIn : canCheckOut) return;
  throw conflict(
    action === 'CHECK_IN' ? 'Chưa tới giờ vào ca, hoặc bạn đã vào ca rồi' : 'Bạn chưa vào ca, hoặc đã ra ca rồi',
    'ATTENDANCE_NOT_ALLOWED',
  );
}

export async function getTodayShifts(auth: AuthContext): Promise<TodayShift[]> {
  const today = getStoreDate();
  const now = new Date();
  const assignments = await prisma.shiftAssignment.findMany({
    where: {
      userId: auth.userId,
      shift: {
        date: { gte: addDays(today, -1), lte: today },
        endsAt: { gte: new Date(now.getTime() - CHECK_OUT_GRACE_HOURS * HOUR_MS) },
        schedule: { status: 'PUBLISHED' },
      },
    },
    include: attendanceInclude,
    orderBy: { shift: { startsAt: 'asc' } },
  });
  return Promise.all(
    assignments.map(async (assignment) => {
      const { branchId } = assignment.shift.schedule;
      const [policy, networks] = await Promise.all([findPolicy(prisma, branchId), findNetworks(prisma, branchId)]);
      const { opensAt, canCheckIn, canCheckOut } = getWindow(assignment, policy.earlyCheckInMinutes);
      return {
        shift: toMyShift(assignment),
        attendance: toAttendanceTimes(assignment.attendance),
        canCheckIn,
        canCheckOut,
        checkInOpensAt: opensAt.toISOString(),
        isNetworkAllowed: isIpAllowed(auth.ipAddress, networks),
        hasPendingRequest: assignment.requests.length > 0,
      };
    }),
  );
}

export async function recordAttendance(auth: AuthContext, assignmentId: number, action: AttendanceAction) {
  const record = await prisma.$transaction(async (tx) => {
    const assignment = await lockAssignment(tx, assignmentId);
    if (assignment.userId !== auth.userId) throw notFound('Không tìm thấy ca làm');
    const { branchId } = assignment.shift.schedule;
    await assertMonthOpen(tx, branchId, assignment.shift.date);
    await assertActionAllowed(assignment, action);
    if (!isIpAllowed(auth.ipAddress, await findNetworks(tx, branchId))) {
      throw conflict('Bạn không dùng mạng của cửa hàng, hãy gửi yêu cầu để quản lý duyệt', 'NETWORK_NOT_ALLOWED');
    }
    const now = new Date();
    return saveAttendance(
      tx,
      assignment,
      action === 'CHECK_IN'
        ? { checkInAt: now, checkInIp: auth.ipAddress }
        : { checkOutAt: now, checkOutIp: auth.ipAddress },
    );
  });
  return toAttendanceTimes(record);
}

export async function listAttendance(auth: AuthContext, query: z.output<typeof attendanceQuerySchema>) {
  assertBranchAccess(auth, query.branchId);
  const where = { shift: { date: query.date, schedule: { branchId: query.branchId, status: 'PUBLISHED' as const } } };
  const [assignments, total] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where,
      include: { ...attendanceInclude, user: { select: { fullName: true } } },
      orderBy: [{ shift: { startsAt: 'asc' } }, { id: 'asc' }],
      ...toPageArgs(query),
    }),
    prisma.shiftAssignment.count({ where }),
  ]);
  const now = new Date();
  const items = assignments.map(({ id, userId, user, position, shift, attendance }): AttendanceEntry => ({
    assignmentId: id,
    employee: { id: userId, name: user.fullName },
    positionName: position.name,
    shiftName: shift.name,
    startTime: shift.startTime,
    endTime: shift.endTime,
    attendance: toAttendanceTimes(attendance),
    isEnded: shift.endsAt < now,
  }));
  return toPaginated(items, total, query);
}
