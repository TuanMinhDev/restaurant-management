import { type AutoAssignResult, addDays, diffMinutes } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { activeStaffWhere } from '../employees/employee.service';
import { type PlannerEmployee, planAssignments } from './auto-assign.planner';
import { lockSchedule } from './schedule.service';

const DAYS_TO_WEEK_END = 6;

async function lockCandidates(tx: Prisma.TransactionClient, scheduleId: number) {
  await tx.$queryRaw`SELECT id FROM schedules WHERE id = ${scheduleId} FOR UPDATE`;
  await tx.$queryRaw`
    SELECT id FROM users WHERE id IN (
      SELECT r.user_id FROM shift_registrations r
      JOIN shifts s ON s.id = r.shift_id
      WHERE s.schedule_id = ${scheduleId}
    ) ORDER BY id FOR UPDATE`;
}

async function loadEmployees(
  tx: Prisma.TransactionClient,
  branchId: number,
  weekStart: string,
  userIds: number[],
): Promise<PlannerEmployee[]> {
  const weekEnd = addDays(weekStart, DAYS_TO_WEEK_END);
  const users = await tx.user.findMany({
    where: { ...activeStaffWhere(branchId), id: { in: userIds } },
    select: {
      id: true,
      positions: { select: { positionId: true } },
      unavailabilities: { where: { date: { gte: weekStart, lte: weekEnd } }, select: { date: true } },
      leaveRequests: {
        where: { status: 'APPROVED', startDate: { lte: weekEnd }, endDate: { gte: weekStart } },
        select: { startDate: true, endDate: true },
      },
      assignments: {
        where: { shift: { date: { gte: addDays(weekStart, -1), lte: addDays(weekEnd, 1) } } },
        select: { shift: { select: { date: true, startsAt: true, endsAt: true, breakMinutes: true } } },
      },
    },
  });
  const dates = Array.from({ length: DAYS_TO_WEEK_END + 1 }, (_, index) => addDays(weekStart, index));
  return users.map(({ id, positions, unavailabilities, leaveRequests, assignments }) => ({
    id,
    positionIds: positions.map(({ positionId }) => positionId),
    blockedDates: [
      ...unavailabilities.map(({ date }) => date),
      ...dates.filter((date) => leaveRequests.some((leave) => leave.startDate <= date && date <= leave.endDate)),
    ],
    busy: assignments.map(({ shift }) => shift),
    weeklyMinutes: assignments
      .filter(({ shift }) => shift.date >= weekStart && shift.date <= weekEnd)
      .reduce((sum, { shift }) => sum + diffMinutes(shift.startsAt, shift.endsAt) - shift.breakMinutes, 0),
  }));
}

export async function autoAssign(auth: AuthContext, scheduleId: number): Promise<AutoAssignResult> {
  return prisma.$transaction(async (tx) => {
    await lockCandidates(tx, scheduleId);
    const schedule = await lockSchedule(tx, auth, scheduleId);
    if (schedule.status === 'PUBLISHED') throw conflict('Lịch đã công bố, hãy xếp tay từng ca');
    const shifts = await tx.shift.findMany({
      where: { scheduleId, startsAt: { gt: new Date() } },
      include: {
        requirements: true,
        assignments: true,
        registrations: { where: { status: { in: ['PENDING', 'STANDBY'] } }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { startsAt: 'asc' },
    });
    const candidateIds = shifts.flatMap(({ registrations }) => registrations.map(({ userId }) => userId));
    const employees = await loadEmployees(tx, schedule.branchId, schedule.weekStart, candidateIds);
    const { plan, missing } = planAssignments(
      shifts.map((shift) => ({
        ...shift,
        candidateIds: shift.registrations
          .map(({ userId }) => userId)
          .filter((userId) => !shift.assignments.some((assignment) => assignment.userId === userId)),
        openings: shift.requirements.map(({ positionId, quantity }) => ({
          positionId,
          quantity: Math.max(
            0,
            quantity - shift.assignments.filter((assignment) => assignment.positionId === positionId).length,
          ),
        })),
      })),
      employees,
    );
    await tx.shiftAssignment.createMany({ data: plan });
    if (plan.length) {
      await tx.shiftRegistration.updateMany({
        where: { OR: plan.map(({ shiftId, userId }) => ({ shiftId, userId })) },
        data: { status: 'ASSIGNED' },
      });
    }
    await recordAudit(tx, auth, {
      action: 'schedule.auto_assign',
      entity: 'schedule',
      entityId: scheduleId,
      after: { assigned: plan.length, missing },
    });
    return { assigned: plan.length, missing };
  });
}
