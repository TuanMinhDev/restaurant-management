import {
  type MyWeek,
  type OpenShift,
  addDays,
  getStoreDate,
  type shiftRegistrationSchema,
  type unavailabilitySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { badRequest, conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchMember } from '../../lib/auth-context';
import {
  assignmentInclude,
  requirementInclude,
  toMyShift,
  toRequirements,
  toShiftInfo,
} from '../scheduling/shift.mapper';

const DAYS_TO_WEEK_END = 6;

async function listOpenShifts(auth: AuthContext, weekStart: string): Promise<OpenShift[]> {
  const shifts = await prisma.shift.findMany({
    where: { schedule: { status: 'OPEN', weekStart, branchId: { in: auth.branchIds } } },
    include: {
      ...requirementInclude,
      schedule: { include: { branch: { select: { id: true, name: true } } } },
      registrations: { select: { userId: true, status: true, note: true } },
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });
  const now = new Date();
  return shifts.map((shift) => {
    const mine = shift.registrations.find(({ userId }) => userId === auth.userId);
    return {
      ...toShiftInfo(shift),
      branch: shift.schedule.branch,
      requirements: toRequirements(shift.requirements),
      registrationCount: shift.registrations.length,
      registrationDeadline: shift.schedule.registrationDeadline.toISOString(),
      isRegistrationOpen: shift.schedule.registrationDeadline > now,
      myRegistration: mine ? { status: mine.status, note: mine.note } : null,
    };
  });
}

export async function getMyWeek(auth: AuthContext, weekStart: string): Promise<MyWeek> {
  const range = { gte: weekStart, lte: addDays(weekStart, DAYS_TO_WEEK_END) };
  const [assignments, openShifts, unavailabilities] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { userId: auth.userId, shift: { date: range, schedule: { status: 'PUBLISHED' } } },
      include: assignmentInclude,
      orderBy: { shift: { startsAt: 'asc' } },
    }),
    listOpenShifts(auth, weekStart),
    prisma.unavailability.findMany({ where: { userId: auth.userId, date: range }, select: { date: true } }),
  ]);
  return { shifts: assignments.map(toMyShift), openShifts, unavailableDates: unavailabilities.map(({ date }) => date) };
}

async function getOpenShift(auth: AuthContext, shiftId: number) {
  const shift = await prisma.shift.findUnique({ where: { id: shiftId }, include: { schedule: true } });
  if (!shift) throw notFound('Không tìm thấy ca');
  assertBranchMember(auth, shift.schedule.branchId);
  if (shift.schedule.status !== 'OPEN' || shift.schedule.registrationDeadline <= new Date()) {
    throw conflict('Đã hết hạn đăng ký ca này', 'REGISTRATION_CLOSED');
  }
  return shift;
}

export async function registerShift(auth: AuthContext, input: z.output<typeof shiftRegistrationSchema>) {
  const { shiftId, note } = input;
  await getOpenShift(auth, shiftId);
  const employee = await prisma.employee.findUnique({ where: { userId: auth.userId } });
  if (employee && employee.status !== 'WORKING') throw badRequest('Bạn đang tạm nghỉ, không thể đăng ký ca');
  await prisma.shiftRegistration.upsert({
    where: { shiftId_userId: { shiftId, userId: auth.userId } },
    create: { shiftId, userId: auth.userId, note },
    update: { note },
  });
}

export async function cancelRegistration(auth: AuthContext, shiftId: number) {
  await getOpenShift(auth, shiftId);
  const { count } = await prisma.shiftRegistration.deleteMany({
    where: { shiftId, userId: auth.userId, status: { not: 'ASSIGNED' } },
  });
  if (count === 0) throw conflict('Bạn đã được xếp ca này, hãy gửi yêu cầu đổi ca');
}

export async function setUnavailability(auth: AuthContext, input: z.output<typeof unavailabilitySchema>) {
  const { date, isUnavailable, note } = input;
  if (date < getStoreDate()) throw badRequest('Không thể đổi ngày đã qua');
  const key = { userId: auth.userId, date };
  if (isUnavailable) {
    await prisma.unavailability.upsert({ where: { userId_date: key }, create: { ...key, note }, update: { note } });
  } else {
    await prisma.unavailability.deleteMany({ where: key });
  }
}

export async function acknowledgeWeek(auth: AuthContext, weekStart: string) {
  await prisma.shiftAssignment.updateMany({
    where: {
      userId: auth.userId,
      acknowledgedAt: null,
      shift: { date: { gte: weekStart, lte: addDays(weekStart, DAYS_TO_WEEK_END) }, schedule: { status: 'PUBLISHED' } },
    },
    data: { acknowledgedAt: new Date() },
  });
}
