import { type ScheduleBoard, addDays, diffMinutes, getWeekDates } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { Schedule } from '../../generated/prisma/client';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { activeStaffWhere } from '../employees/employee.service';
import { requirementInclude, toRequirements, toShiftInfo } from './shift.mapper';

const DAYS_TO_WEEK_END = 6;

export const toScheduleInfo = (schedule: Schedule) => ({
  id: schedule.id,
  weekStart: schedule.weekStart,
  status: schedule.status,
  registrationDeadline: schedule.registrationDeadline.toISOString(),
});

const findShifts = (scheduleId: number) =>
  prisma.shift.findMany({
    where: { scheduleId },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    include: {
      ...requirementInclude,
      assignments: {
        include: { user: { select: { fullName: true } }, position: { select: { name: true } } },
        orderBy: { id: 'asc' },
      },
      registrations: { include: { user: { select: { fullName: true } } }, orderBy: { createdAt: 'asc' } },
    },
  });

async function findBoardEmployees(branchId: number, weekStart: string) {
  const weekEnd = addDays(weekStart, DAYS_TO_WEEK_END);
  const users = await prisma.user.findMany({
    where: activeStaffWhere(branchId),
    orderBy: { fullName: 'asc' },
    select: {
      id: true,
      fullName: true,
      positions: { select: { positionId: true } },
      unavailabilities: { where: { date: { gte: weekStart, lte: weekEnd } }, select: { date: true } },
      leaveRequests: {
        where: { status: 'APPROVED', startDate: { lte: weekEnd }, endDate: { gte: weekStart } },
        select: { startDate: true, endDate: true },
      },
      assignments: {
        where: { shift: { date: { gte: weekStart, lte: weekEnd } } },
        select: { shift: { select: { startsAt: true, endsAt: true, breakMinutes: true } } },
      },
    },
  });
  const dates = getWeekDates(weekStart);
  return users.map((user) => ({
    id: user.id,
    fullName: user.fullName,
    positionIds: user.positions.map(({ positionId }) => positionId),
    weeklyMinutes: user.assignments.reduce(
      (sum, { shift }) => sum + diffMinutes(shift.startsAt, shift.endsAt) - shift.breakMinutes,
      0,
    ),
    unavailableDates: user.unavailabilities.map(({ date }) => date),
    leaveDates: dates.filter((date) =>
      user.leaveRequests.some(({ startDate, endDate }) => startDate <= date && date <= endDate),
    ),
  }));
}

export async function getScheduleBoard(auth: AuthContext, branchId: number, weekStart: string): Promise<ScheduleBoard> {
  assertBranchAccess(auth, branchId);
  const schedule = await prisma.schedule.findUnique({ where: { branchId_weekStart: { branchId, weekStart } } });
  if (!schedule) return { schedule: null, shifts: [], employees: [] };
  const [shifts, employees] = await Promise.all([findShifts(schedule.id), findBoardEmployees(branchId, weekStart)]);
  return {
    schedule: toScheduleInfo(schedule),
    employees,
    shifts: shifts.map((shift) => ({
      ...toShiftInfo(shift),
      requirements: toRequirements(shift.requirements),
      assignments: shift.assignments.map((assignment) => ({
        id: assignment.id,
        userId: assignment.userId,
        fullName: assignment.user.fullName,
        positionId: assignment.positionId,
        positionName: assignment.position.name,
        isAcknowledged: assignment.acknowledgedAt !== null,
      })),
      registrations: shift.registrations.map(({ userId, user, status, note }) => ({
        userId,
        fullName: user.fullName,
        status,
        note,
      })),
    })),
  };
}
