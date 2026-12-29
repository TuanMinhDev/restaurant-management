import { CHECK_OUT_GRACE_HOURS, PERMISSIONS } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { findBranchUserIds } from '../auth/auth.repository';
import type { Reminder } from './reminder.types';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const START_NOTICE_MS = HOUR_MS;
const MISSING_DELAY_MS = 15 * MINUTE_MS;

const after = (now: Date, ms: number) => new Date(now.getTime() + ms);

const findAssignments = (shift: object, extra: object) =>
  prisma.shiftAssignment.findMany({
    where: { shift: { ...shift, schedule: { status: 'PUBLISHED' } }, ...extra },
    include: { shift: { include: { schedule: true } }, user: { select: { fullName: true } } },
  });

export async function findShiftStartReminders(now: Date): Promise<Reminder[]> {
  const assignments = await findAssignments(
    { startsAt: { gt: now, lte: after(now, START_NOTICE_MS) } },
    { attendance: null },
  );
  return assignments.map(({ id, userId, shift }) => ({
    key: `shift-start:${id}:${userId}:${shift.startsAt.getTime()}`,
    userIds: [userId],
    title: 'Sắp tới ca làm',
    body: `${shift.name} bắt đầu lúc ${shift.startTime}`,
    link: '/dashboard/my-work?tab=today',
  }));
}

export async function findMissingCheckInReminders(now: Date): Promise<Reminder[]> {
  const assignments = await findAssignments(
    { startsAt: { lte: after(now, -MISSING_DELAY_MS) }, endsAt: { gt: now } },
    { attendance: null, requests: { none: { kind: 'CHECK_IN', status: 'PENDING' } } },
  );
  const reminders = assignments.map(async ({ id, userId, user, shift }): Promise<Reminder[]> => {
    const managers = await findBranchUserIds(prisma, shift.schedule.branchId, PERMISSIONS.ATTENDANCE_MANAGE);
    return [
      {
        key: `check-in:${id}:${userId}`,
        userIds: [userId],
        title: 'Bạn chưa vào ca',
        body: `${shift.name} đã bắt đầu lúc ${shift.startTime}`,
        link: '/dashboard/my-work?tab=today',
      },
      {
        key: `check-in-manager:${id}:${userId}`,
        userIds: managers.filter((managerId) => managerId !== userId),
        title: 'Nhân viên chưa vào ca',
        body: `${user.fullName}, ${shift.name} từ ${shift.startTime}`,
        link: '/dashboard/attendance?tab=daily',
      },
    ];
  });
  return (await Promise.all(reminders)).flat();
}

export async function findMissingCheckOutReminders(now: Date): Promise<Reminder[]> {
  const assignments = await findAssignments(
    { endsAt: { lte: after(now, -MISSING_DELAY_MS), gt: after(now, -CHECK_OUT_GRACE_HOURS * HOUR_MS) } },
    {
      attendance: { checkInAt: { not: null }, checkOutAt: null },
      requests: { none: { kind: { in: ['CHECK_OUT', 'CORRECTION'] }, status: 'PENDING' } },
    },
  );
  return assignments.map(({ id, userId, shift }) => ({
    key: `check-out:${id}:${userId}`,
    userIds: [userId],
    title: 'Bạn chưa ra ca',
    body: `${shift.name} đã kết thúc lúc ${shift.endTime}, hãy bấm Ra ca`,
    link: '/dashboard/my-work?tab=today',
  }));
}
