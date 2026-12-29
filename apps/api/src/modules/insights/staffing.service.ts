import {
  FORECAST_WEEKS,
  type StaffingInsight,
  type StaffingLevel,
  addDays,
  getShiftRange,
  getStoreDate,
  getStoreTime,
  getWeekDates,
  type staffingQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { type NumericRow, createScope, storeDay, storeHour } from '../reports/report.scope';
import { forecastQuantity } from './forecast.calculator';

const HOUR_MS = 3_600_000;
const HISTORY_DAYS = FORECAST_WEEKS * 7 + 7;

async function findHourlyOrders(branchId: number, today: string) {
  const { range } = createScope({ in: [branchId] }, addDays(today, -HISTORY_DAYS), addDays(today, -1));
  const createdAt = Prisma.sql`o.created_at`;
  const rows = await prisma.$queryRaw<({ day: string } & NumericRow<'hour' | 'orders'>)[]>`
    SELECT ${storeDay(createdAt)} AS day, ${storeHour(createdAt)} AS hour, COUNT(*) AS orders
    FROM orders o
    WHERE o.branch_id = ${branchId} AND o.status <> 'CANCELLED' AND o.created_at BETWEEN ${range.gte} AND ${range.lte}
    GROUP BY day, hour`;
  const history = new Map<number, Map<string, number>>();
  for (const { day, hour, orders } of rows) {
    const daily = history.get(Number(hour)) ?? new Map<string, number>();
    daily.set(day, Number(orders));
    history.set(Number(hour), daily);
  }
  return { history, firstDate: rows.map(({ day }) => day).sort()[0] ?? null };
}

const getLevel = (assigned: number, suggested: number): StaffingLevel =>
  assigned < suggested ? 'UNDER' : assigned > suggested ? 'OVER' : 'ENOUGH';

export async function getStaffingInsight(
  auth: AuthContext,
  { branchId, weekStart, ordersPerStaffHour }: z.output<typeof staffingQuerySchema>,
): Promise<StaffingInsight> {
  assertBranchAccess(auth, branchId);
  const today = getStoreDate();
  const yesterday = addDays(today, -1);
  const [{ history, firstDate }, schedule, templates] = await Promise.all([
    findHourlyOrders(branchId, today),
    prisma.schedule.findUnique({
      where: { branchId_weekStart: { branchId, weekStart } },
      include: { shifts: { include: { _count: { select: { assignments: true } } }, orderBy: { startsAt: 'asc' } } },
    }),
    prisma.shiftTemplate.findMany({ where: { branchId }, orderBy: { startTime: 'asc' } }),
  ]);
  const shifts = schedule
    ? schedule.shifts.map(({ id, _count, ...shift }) => ({
        ...shift,
        key: `shift-${id}`,
        assigned: _count.assignments,
      }))
    : getWeekDates(weekStart).flatMap((date) =>
        templates.map(({ id, name, startTime, endTime }) => ({
          key: `${date}-${id}`,
          date,
          name,
          startTime,
          endTime,
          ...getShiftRange(date, startTime, endTime),
          assigned: 0,
        })),
      );
  const getExpected = (moment: Date) => {
    const hour = Number(getStoreTime(moment).slice(0, 2));
    const daily = history.get(hour);
    return daily ? forecastQuantity(daily, getStoreDate(moment), firstDate, yesterday) : 0;
  };
  const daysOfData = firstDate ? (Date.parse(today) - Date.parse(firstDate)) / 86_400_000 : 0;
  return {
    weeksOfData: Math.min(FORECAST_WEEKS, Math.floor(daysOfData / 7)),
    hasSchedule: schedule !== null,
    shifts: shifts.map(({ key, date, name, startTime, endTime, startsAt, endsAt, assigned }) => {
      const hours = Math.ceil((endsAt.getTime() - startsAt.getTime()) / HOUR_MS);
      const demand = Array.from({ length: hours }, (_, index) => {
        const moment = new Date(startsAt.getTime() + index * HOUR_MS);
        return { hour: getStoreTime(moment), orders: getExpected(moment) };
      });
      const peak = demand.reduce((best, item) => (item.orders > best.orders ? item : best));
      const suggested = Math.max(1, Math.ceil(peak.orders / ordersPerStaffHour));
      return {
        key,
        date,
        name,
        startTime,
        endTime,
        expectedOrders: Math.round(demand.reduce((sum, { orders }) => sum + orders, 0)),
        peakHour: peak.hour,
        peakOrders: Math.round(peak.orders * 10) / 10,
        suggested,
        assigned,
        level: getLevel(assigned, suggested),
      };
    }),
  };
}
