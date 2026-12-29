import { type AttendanceTimes, calculateAttendance } from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import type { AttendanceRecord, Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import { assignmentInclude } from '../scheduling/shift.mapper';

const DEFAULT_POLICY = { earlyCheckInMinutes: 30, lateGraceMinutes: 5 };

export const attendanceInclude = {
  ...assignmentInclude,
  attendance: true,
  requests: { where: { status: 'PENDING' }, select: { kind: true } },
} as const satisfies Prisma.ShiftAssignmentInclude;

export type AttendanceAssignment = Prisma.ShiftAssignmentGetPayload<{ include: typeof attendanceInclude }>;

export const findPolicy = async (db: DbClient, branchId: number) =>
  (await db.attendancePolicy.findUnique({ where: { branchId } })) ?? DEFAULT_POLICY;

export const findNetworks = (db: DbClient, branchId: number) =>
  db.branchNetwork.findMany({
    where: { branchId },
    select: { id: true, address: true, label: true },
    orderBy: { id: 'asc' },
  });

export async function lockAssignment(tx: Prisma.TransactionClient, id: number) {
  await tx.$queryRaw`SELECT id FROM shift_assignments WHERE id = ${id} FOR UPDATE`;
  const assignment = await tx.shiftAssignment.findUnique({ where: { id }, include: attendanceInclude });
  if (!assignment) throw notFound('Không tìm thấy ca làm');
  if (assignment.shift.schedule.status !== 'PUBLISHED') throw conflict('Lịch của ca này chưa được công bố');
  return assignment;
}

type RecordChanges = Partial<
  Pick<AttendanceRecord, 'checkInAt' | 'checkOutAt' | 'checkInIp' | 'checkOutIp' | 'isAdjusted'>
>;

export async function saveAttendance(
  tx: Prisma.TransactionClient,
  { id, attendance, shift }: AttendanceAssignment,
  changes: RecordChanges,
) {
  const { lateGraceMinutes } = await findPolicy(tx, shift.schedule.branchId);
  const checkInAt = changes.checkInAt ?? attendance?.checkInAt ?? null;
  const checkOutAt = changes.checkOutAt ?? attendance?.checkOutAt ?? null;
  if (checkInAt && checkOutAt && checkOutAt <= checkInAt) throw conflict('Giờ ra phải sau giờ vào');
  const data = {
    ...changes,
    checkInAt,
    checkOutAt,
    ...calculateAttendance({
      startsAt: shift.startsAt,
      endsAt: shift.endsAt,
      breakMinutes: shift.breakMinutes,
      checkInAt,
      checkOutAt,
      lateGraceMinutes,
    }),
  };
  return tx.attendanceRecord.upsert({
    where: { assignmentId: id },
    create: { ...data, assignmentId: id },
    update: data,
  });
}

export const toAttendanceTimes = (record: AttendanceRecord | null): AttendanceTimes | null =>
  record && {
    checkInAt: record.checkInAt?.toISOString() ?? null,
    checkOutAt: record.checkOutAt?.toISOString() ?? null,
    workedMinutes: record.workedMinutes,
    lateMinutes: record.lateMinutes,
    earlyMinutes: record.earlyMinutes,
    isAdjusted: record.isAdjusted,
  };
