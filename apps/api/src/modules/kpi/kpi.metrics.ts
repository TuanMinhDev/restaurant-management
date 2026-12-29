import { type KpiMetric, endOfStoreDay, getMonthRange, startOfStoreDay } from '@restaurant/shared';
import type { DbClient } from '../../config/database';

type AutoMetric = Exclude<KpiMetric, 'MANUAL_SCORE'>;
export type MetricValues = Record<AutoMetric, number | null>;

const round = (value: number) => Math.round(value * 100) / 100;
const toPercent = (part: number, total: number) => (total === 0 ? null : round((part / total) * 100));

function groupByUser<T>(rows: T[], getUserId: (row: T) => number | null) {
  const groups = new Map<number, T[]>();
  for (const row of rows) {
    const userId = getUserId(row);
    if (userId !== null) groups.set(userId, [...(groups.get(userId) ?? []), row]);
  }
  return (userId: number) => groups.get(userId) ?? [];
}

export async function loadMetrics(db: DbClient, branchId: number, month: string, userIds: number[]) {
  const { from, to } = getMonthRange(month);
  const range = { gte: startOfStoreDay(from), lte: endOfStoreDay(to) };
  const inMonth = { gte: from, lte: to };
  const users = { in: userIds };
  const [handled, cooked, assignments, checks, counts, revenue, ratings] = await Promise.all([
    db.orderStatusLog.groupBy({
      by: ['changedById', 'orderId'],
      where: { changedById: users, createdAt: range, order: { branchId } },
    }),
    db.orderItem.findMany({
      where: { preparedById: users, finishedAt: range, order: { branchId } },
      select: { preparedById: true, quantity: true, startedAt: true, finishedAt: true, remakeCount: true },
    }),
    db.shiftAssignment.findMany({
      where: {
        userId: users,
        shift: { date: inMonth, endsAt: { lt: new Date() }, schedule: { branchId, status: 'PUBLISHED' } },
      },
      select: { userId: true, attendance: true },
    }),
    db.checklistCheck.groupBy({
      by: ['userId'],
      where: { userId: users, date: inMonth, item: { template: { branchId } } },
      _count: true,
    }),
    db.stocktakeItem.findMany({
      where: { stocktake: { status: 'APPROVED', assigneeId: users, reviewedAt: range, warehouse: { branchId } } },
      select: { systemQuantity: true, countedQuantity: true, stocktake: { select: { assigneeId: true } } },
    }),
    db.order.aggregate({
      where: { branchId, status: 'COMPLETED', paymentStatus: 'PAID', completedAt: range },
      _sum: { total: true },
    }),
    db.orderReview.aggregate({ where: { branchId, createdAt: range }, _avg: { rating: true } }),
  ]);
  const getCooked = groupByUser(cooked, ({ preparedById }) => preparedById);
  const getShifts = groupByUser(assignments, ({ userId }) => userId);
  const getCounts = groupByUser(counts, ({ stocktake }) => stocktake.assigneeId);
  const getHandled = groupByUser(handled, ({ changedById }) => changedById);

  return (userId: number): MetricValues => {
    const items = getCooked(userId);
    const shifts = getShifts(userId);
    const worked = shifts.filter(({ attendance }) => attendance?.checkInAt && attendance.checkOutAt);
    const lines = getCounts(userId);
    const cookMinutes = items.reduce(
      (sum, { startedAt, finishedAt }) =>
        startedAt && finishedAt ? sum + (finishedAt.getTime() - startedAt.getTime()) / 60_000 : sum,
      0,
    );
    const workedMinutes = worked.reduce((sum, { attendance }) => sum + (attendance?.workedMinutes ?? 0), 0);
    return {
      ORDERS_HANDLED: getHandled(userId).length,
      ITEMS_COOKED: items.reduce((sum, { quantity }) => sum + quantity, 0),
      AVERAGE_COOK_MINUTES: items.length ? round(cookMinutes / items.length) : null,
      REMAKE_RATE: toPercent(items.filter(({ remakeCount }) => remakeCount > 0).length, items.length),
      ATTENDANCE_RATE: toPercent(worked.length, shifts.length),
      ON_TIME_RATE: toPercent(worked.filter(({ attendance }) => !attendance?.lateMinutes).length, worked.length),
      WORKED_HOURS: round(workedMinutes / 60),
      CHECKLIST_DONE: checks.find((row) => row.userId === userId)?._count ?? 0,
      STOCKTAKE_ACCURACY: toPercent(
        lines.filter((line) => Number(line.systemQuantity) === Number(line.countedQuantity)).length,
        lines.length,
      ),
      BRANCH_REVENUE: revenue._sum.total ?? 0,
      CUSTOMER_RATING: ratings._avg.rating === null ? null : round(ratings._avg.rating),
    };
  };
}
