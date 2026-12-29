import {
  type RegistrationStatus,
  addDays,
  type assignmentSchema,
  getShiftRange,
  type shiftSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma, Schedule, Shift } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { assertPositionsExist } from '../employees/position.service';
import { notify } from '../notifications/notification.service';
import { assertMonthOpen } from '../timesheets/timesheet.guard';
import { assertAssignable, assertNoOverlap, lockUser } from './assignment.policy';
import { lockSchedule } from './schedule.service';

type ShiftInput = z.output<typeof shiftSchema>;
type Transaction = Prisma.TransactionClient;

const DAYS_TO_WEEK_END = 6;

const describe = ({ name, date, startTime, endTime }: Pick<Shift, 'name' | 'date' | 'startTime' | 'endTime'>) =>
  `${name}, ${startTime} - ${endTime} ngày ${date}`;

async function notifyChange(schedule: Schedule, userIds: number[], title: string, shift: Shift) {
  if (schedule.status !== 'PUBLISHED') return;
  await notify({ userIds, title, body: describe(shift), link: '/dashboard/my-work?tab=schedule' });
}

async function validateShift(tx: Transaction, schedule: Schedule, input: ShiftInput) {
  if (input.date < schedule.weekStart || input.date > addDays(schedule.weekStart, DAYS_TO_WEEK_END)) {
    throw invalidField('date', 'Ngày phải nằm trong tuần của lịch');
  }
  await assertMonthOpen(tx, schedule.branchId, input.date);
  await assertPositionsExist(
    tx,
    input.requirements.map(({ positionId }) => positionId),
  );
}

async function lockShift(tx: Transaction, auth: AuthContext, id: number, candidateId?: number) {
  const [target] = await tx.$queryRaw<{ scheduleId: number }[]>`
    SELECT s.id AS scheduleId FROM schedules s
    JOIN shifts f ON f.schedule_id = s.id
    WHERE f.id = ${id} FOR UPDATE`;
  if (!target) throw notFound('Không tìm thấy ca');
  await tx.$queryRaw`
    SELECT a.id FROM shift_assignments a
    JOIN users u ON u.id = a.user_id
    WHERE a.shift_id = ${id} FOR UPDATE`;
  if (candidateId) await lockUser(tx, candidateId);
  const schedule = await lockSchedule(tx, auth, Number(target.scheduleId));
  const shift = await tx.shift.findUniqueOrThrow({
    where: { id },
    include: { assignments: { include: { attendance: true, requests: { select: { id: true } } } } },
  });
  await assertMonthOpen(tx, schedule.branchId, shift.date);
  return { schedule, shift };
}

const hasAttendance = ({ attendance, requests }: { attendance: unknown; requests: unknown[] }) =>
  attendance !== null || requests.length > 0;

const attendanceExists = () => conflict('Ca đã có dữ liệu chấm công, không thể thay đổi', 'HAS_ATTENDANCE');

export async function createShift(auth: AuthContext, scheduleId: number, input: ShiftInput) {
  return prisma.$transaction(async (tx) => {
    const schedule = await lockSchedule(tx, auth, scheduleId);
    await validateShift(tx, schedule, input);
    const { requirements, ...data } = input;
    const { id } = await tx.shift.create({
      data: {
        ...data,
        ...getShiftRange(input.date, input.startTime, input.endTime),
        scheduleId,
        requirements: { create: requirements },
      },
    });
    await recordAudit(tx, auth, { action: 'shift.create', entity: 'shift', entityId: id, after: input });
    return { id };
  });
}

export async function updateShift(auth: AuthContext, id: number, input: ShiftInput) {
  const { schedule, shift, userIds } = await prisma.$transaction(async (tx) => {
    const current = await lockShift(tx, auth, id);
    await validateShift(tx, current.schedule, input);
    const range = getShiftRange(input.date, input.startTime, input.endTime);
    const { assignments, ...before } = current.shift;
    const isMoved =
      range.startsAt.getTime() !== before.startsAt.getTime() || range.endsAt.getTime() !== before.endsAt.getTime();
    if (isMoved || input.breakMinutes !== before.breakMinutes) {
      if (assignments.some(hasAttendance)) throw attendanceExists();
    }
    if (isMoved) {
      for (const { id: assignmentId, userId } of assignments) {
        await assertNoOverlap(tx, {
          userId,
          shift: { ...range, date: input.date },
          excludedAssignmentIds: [assignmentId],
        });
      }
      await tx.shiftAssignment.updateMany({ where: { shiftId: id }, data: { acknowledgedAt: null } });
    }
    const { requirements, ...data } = input;
    const updated = await tx.shift.update({
      where: { id },
      data: { ...data, ...range, requirements: { deleteMany: {}, create: requirements } },
    });
    await recordAudit(tx, auth, { action: 'shift.update', entity: 'shift', entityId: id, before, after: input });
    return {
      schedule: current.schedule,
      shift: updated,
      userIds: isMoved ? assignments.map(({ userId }) => userId) : [],
    };
  });
  await notifyChange(schedule, userIds, 'Ca làm của bạn đổi giờ', shift);
}

export async function deleteShift(auth: AuthContext, id: number) {
  const { schedule, shift } = await prisma.$transaction(async (tx) => {
    const current = await lockShift(tx, auth, id);
    if (current.shift.assignments.some(hasAttendance)) throw attendanceExists();
    await tx.shiftAssignment.deleteMany({ where: { shiftId: id } });
    await tx.shift.delete({ where: { id } });
    await recordAudit(tx, auth, {
      action: 'shift.delete',
      entity: 'shift',
      entityId: id,
      before: { shift: describe(current.shift), userIds: current.shift.assignments.map(({ userId }) => userId) },
    });
    return current;
  });
  await notifyChange(
    schedule,
    shift.assignments.map(({ userId }) => userId),
    'Ca làm của bạn bị hủy',
    shift,
  );
}

export async function assignEmployee(
  auth: AuthContext,
  shiftId: number,
  { userId, positionId }: z.output<typeof assignmentSchema>,
) {
  try {
    const { schedule, shift } = await prisma.$transaction(async (tx) => {
      const current = await lockShift(tx, auth, shiftId, userId);
      await assertAssignable(tx, { userId, positionId, branchId: current.schedule.branchId, shift: current.shift });
      const { id } = await tx.shiftAssignment.create({ data: { shiftId, userId, positionId } });
      await tx.shiftRegistration.updateMany({ where: { shiftId, userId }, data: { status: 'ASSIGNED' } });
      await recordAudit(tx, auth, {
        action: 'shift.assign',
        entity: 'shift',
        entityId: shiftId,
        after: { assignmentId: id, userId, positionId, shift: describe(current.shift) },
      });
      return current;
    });
    await notifyChange(schedule, [userId], 'Bạn được xếp thêm ca', shift);
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Nhân viên đã có trong ca này');
    throw error;
  }
}

export async function removeAssignment(auth: AuthContext, assignmentId: number) {
  const target = await prisma.shiftAssignment.findUnique({ where: { id: assignmentId } });
  if (!target) throw notFound('Nhân viên không còn trong ca này');
  const { schedule, shift } = await prisma.$transaction(async (tx) => {
    const current = await lockShift(tx, auth, target.shiftId);
    const assignment = current.shift.assignments.find(({ id }) => id === assignmentId);
    if (!assignment) throw notFound('Nhân viên không còn trong ca này');
    if (hasAttendance(assignment)) throw attendanceExists();
    await tx.shiftAssignment.delete({ where: { id: assignmentId } });
    await tx.shiftRegistration.updateMany({
      where: { shiftId: target.shiftId, userId: assignment.userId },
      data: { status: current.schedule.status === 'PUBLISHED' ? 'REJECTED' : 'PENDING' },
    });
    await recordAudit(tx, auth, {
      action: 'shift.unassign',
      entity: 'shift',
      entityId: target.shiftId,
      before: { userId: assignment.userId, shift: describe(current.shift) },
    });
    return current;
  });
  await notifyChange(schedule, [target.userId], 'Bạn được rút khỏi ca', shift);
}

export async function reviewRegistration(
  auth: AuthContext,
  shiftId: number,
  userId: number,
  status: Exclude<RegistrationStatus, 'ASSIGNED'>,
) {
  await prisma.$transaction(async (tx) => {
    await lockShift(tx, auth, shiftId);
    const { count } = await tx.shiftRegistration.updateMany({
      where: { shiftId, userId, status: { not: 'ASSIGNED' } },
      data: { status },
    });
    if (count === 0) throw conflict('Đăng ký đã thay đổi, hãy tải lại');
  });
}
