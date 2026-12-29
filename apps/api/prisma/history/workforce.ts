import { addDays, getShiftRange, getStoreDate, getWeekStart } from '@restaurant/shared';
import type { PrismaClient } from '../../src/generated/prisma/client';
import type { Random } from './random';

const MINUTE_MS = 60_000;
const LATE_CHANCE = 0.12;

interface Member {
  userId: number;
  positionId: number;
  templateIndex: number;
}

export async function createAttendanceHistory(
  db: PrismaClient,
  random: Random,
  { branchId, members, weeks }: { branchId: number; members: Member[]; weeks: number },
) {
  const templates = await db.shiftTemplate.findMany({ where: { branchId }, orderBy: { startTime: 'asc' } });
  const currentWeek = getWeekStart(getStoreDate());
  let count = 0;
  for (let offset = weeks; offset >= 1; offset -= 1) {
    const weekStart = addDays(currentWeek, -offset * 7);
    if (await db.schedule.findUnique({ where: { branchId_weekStart: { branchId, weekStart } } })) continue;
    const publishedAt = new Date(`${addDays(weekStart, -2)}T10:00:00+07:00`);
    const schedule = await db.schedule.create({
      data: { branchId, weekStart, status: 'PUBLISHED', registrationDeadline: publishedAt, publishedAt },
    });
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(weekStart, day);
      for (const [index, { name, startTime, endTime, breakMinutes }] of templates.entries()) {
        const { startsAt, endsAt } = getShiftRange(date, startTime, endTime);
        const shift = await db.shift.create({
          data: { scheduleId: schedule.id, date, name, startTime, endTime, breakMinutes, startsAt, endsAt },
        });
        const working = members.filter((member, position) => member.templateIndex === index && (day + position) % 7);
        for (const { userId, positionId } of working) {
          const lateMinutes = random.next() < LATE_CHANCE ? random.between(6, 25) : 0;
          const shiftMinutes = (endsAt.getTime() - startsAt.getTime()) / MINUTE_MS;
          await db.shiftAssignment.create({
            data: {
              shiftId: shift.id,
              userId,
              positionId,
              acknowledgedAt: publishedAt,
              attendance: {
                create: {
                  checkInAt: new Date(startsAt.getTime() + (lateMinutes || -5) * MINUTE_MS),
                  checkOutAt: endsAt,
                  workedMinutes: shiftMinutes - breakMinutes - lateMinutes,
                  lateMinutes,
                },
              },
            },
          });
          count += 1;
        }
      }
    }
  }
  return count;
}
