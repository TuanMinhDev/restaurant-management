import {
  type ScheduleSource,
  addDays,
  type createScheduleSchema,
  getShiftRange,
  getWeekDates,
  getWeekStart,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest, conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { getActiveBranch } from '../branches/branch.service';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';
import { toScheduleInfo } from './schedule-board.service';

type CreateInput = z.output<typeof createScheduleSchema>;
type ShiftData = Omit<Prisma.ShiftCreateWithoutScheduleInput, 'startsAt' | 'endsAt'>;

const DAYS_PER_WEEK = 7;
const MY_WORK_LINK = '/dashboard/my-work';

const toRequirementLinks = (requirements: { positionId: number; quantity: number }[]) => ({
  create: requirements.map(({ positionId, quantity }) => ({ positionId, quantity })),
});

async function buildFromTemplates(db: DbClient, branchId: number, weekStart: string): Promise<ShiftData[]> {
  const templates = await db.shiftTemplate.findMany({ where: { branchId }, include: { requirements: true } });
  if (templates.length === 0) throw badRequest('Chi nhánh chưa có mẫu ca, hãy tạo mẫu ca trước');
  return getWeekDates(weekStart).flatMap((date) =>
    templates.map(({ name, startTime, endTime, breakMinutes, requirements }) => ({
      date,
      name,
      startTime,
      endTime,
      breakMinutes,
      requirements: toRequirementLinks(requirements),
    })),
  );
}

async function buildFromPreviousWeek(db: DbClient, branchId: number, weekStart: string): Promise<ShiftData[]> {
  const shifts = await db.shift.findMany({
    where: { schedule: { branchId, weekStart: addDays(weekStart, -DAYS_PER_WEEK) } },
    include: { requirements: true },
  });
  if (shifts.length === 0) throw badRequest('Tuần trước chưa có ca nào để sao chép');
  return shifts.map(({ date, name, startTime, endTime, breakMinutes, requirements }) => ({
    date: addDays(date, DAYS_PER_WEEK),
    name,
    startTime,
    endTime,
    breakMinutes,
    requirements: toRequirementLinks(requirements),
  }));
}

const shiftBuilders: Record<
  ScheduleSource,
  (db: DbClient, branchId: number, weekStart: string) => Promise<ShiftData[]>
> = { TEMPLATE: buildFromTemplates, PREVIOUS_WEEK: buildFromPreviousWeek, EMPTY: async () => [] };

export async function createSchedule(auth: AuthContext, input: CreateInput) {
  const { branchId, weekStart, source, registrationDeadline } = input;
  assertBranchAccess(auth, branchId);
  await getActiveBranch(prisma, branchId);
  if (weekStart < getWeekStart()) throw badRequest('Không thể tạo lịch cho tuần đã qua');
  try {
    return await prisma.$transaction(async (tx) => {
      const shifts = await shiftBuilders[source](tx, branchId, weekStart);
      const schedule = await tx.schedule.create({ data: { branchId, weekStart, registrationDeadline } });
      for (const shift of shifts) {
        await tx.shift.create({
          data: {
            ...shift,
            ...getShiftRange(shift.date, shift.startTime, shift.endTime),
            schedule: { connect: { id: schedule.id } },
          },
        });
      }
      await recordAudit(tx, auth, {
        action: 'schedule.create',
        entity: 'schedule',
        entityId: schedule.id,
        after: { branchId, weekStart, source, shifts: shifts.length },
      });
      return toScheduleInfo(schedule);
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Tuần này đã có lịch, hãy tải lại');
    throw error;
  }
}

export async function lockSchedule(tx: Prisma.TransactionClient, auth: AuthContext, id: number) {
  await tx.$queryRaw`SELECT id FROM schedules WHERE id = ${id} FOR UPDATE`;
  const schedule = await tx.schedule.findUnique({ where: { id } });
  if (!schedule) throw notFound('Không tìm thấy lịch');
  assertBranchAccess(auth, schedule.branchId);
  return schedule;
}

function assertFutureDeadline(deadline: Date) {
  if (deadline <= new Date()) throw invalidField('registrationDeadline', 'Hạn đăng ký phải ở tương lai');
}

export async function openRegistration(auth: AuthContext, id: number, registrationDeadline: string) {
  const deadline = new Date(registrationDeadline);
  assertFutureDeadline(deadline);
  const { schedule, isNew } = await prisma.$transaction(async (tx) => {
    const current = await lockSchedule(tx, auth, id);
    if (current.status === 'PUBLISHED') throw conflict('Lịch đã công bố, không thể mở đăng ký');
    const updated = await tx.schedule.update({
      where: { id },
      data: { status: 'OPEN', registrationDeadline: deadline },
    });
    await recordAudit(tx, auth, {
      action: 'schedule.open',
      entity: 'schedule',
      entityId: id,
      after: { registrationDeadline },
    });
    return { schedule: updated, isNew: current.status === 'DRAFT' };
  });
  if (isNew) {
    const staff = await prisma.user.findMany({ where: activeStaffWhere(schedule.branchId), select: { id: true } });
    await notify({
      userIds: staff.map(({ id: userId }) => userId).filter((userId) => userId !== auth.userId),
      title: 'Mở đăng ký ca',
      body: `Bạn có thể đăng ký ca cho tuần bắt đầu ngày ${schedule.weekStart}`,
      link: `${MY_WORK_LINK}?tab=register`,
    });
  }
}

export async function publishSchedule(auth: AuthContext, id: number) {
  const { weekStart, userIds } = await prisma.$transaction(async (tx) => {
    const schedule = await lockSchedule(tx, auth, id);
    if (schedule.status === 'PUBLISHED') throw conflict('Lịch đã được công bố');
    const assignments = await tx.shiftAssignment.findMany({
      where: { shift: { scheduleId: id } },
      select: { userId: true },
    });
    if (assignments.length === 0) throw badRequest('Hãy xếp ít nhất một nhân viên trước khi công bố');
    const registrations = await tx.shiftRegistration.findMany({
      where: { shift: { scheduleId: id } },
      select: { userId: true },
    });
    await tx.shiftRegistration.updateMany({
      where: { shift: { scheduleId: id }, status: 'PENDING' },
      data: { status: 'REJECTED' },
    });
    await tx.schedule.update({ where: { id }, data: { status: 'PUBLISHED', publishedAt: new Date() } });
    await recordAudit(tx, auth, {
      action: 'schedule.publish',
      entity: 'schedule',
      entityId: id,
      after: { weekStart: schedule.weekStart, assignments: assignments.length },
    });
    return { weekStart: schedule.weekStart, userIds: [...assignments, ...registrations].map(({ userId }) => userId) };
  });
  await notify({
    userIds: userIds.filter((userId) => userId !== auth.userId),
    title: 'Đã có lịch làm việc',
    body: `Lịch tuần bắt đầu ngày ${weekStart} đã được công bố`,
    link: `${MY_WORK_LINK}?tab=schedule`,
  });
}
