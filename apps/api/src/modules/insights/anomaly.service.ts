import { type Anomaly, addDays, formatCurrency, getStoreDate } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { type NumericRow, createScope, soldWhere } from '../reports/report.scope';
import { forecastQuantity } from './forecast.calculator';

const RECENT_DAYS = 7;
const BASELINE_DAYS = 28;
const LIMITS = {
  revenueRatio: 0.7,
  revenueCriticalRatio: 0.5,
  stockLossRate: 0.03,
  stockLossAmount: 200_000,
  staffCases: 3,
  refundRate: 0.03,
  cashShortage: 50_000,
  cashShortageCritical: 300_000,
  cookTimeRatio: 1.3,
  cookedItems: 10,
  lateCases: 3,
  rating: 3.5,
  reviews: 3,
};

interface Period {
  branchId: number;
  recent: { gte: Date; lte: Date };
  baseline: { gte: Date; lte: Date };
  today: string;
}

const formatPercent = (rate: number) => `${Math.round(rate * 100)}%`;

const sumRevenue = async (branchId: number, from: string, to: string) =>
  (
    await prisma.order.aggregate({
      where: soldWhere(createScope({ in: [branchId] }, from, to)),
      _sum: { total: true },
    })
  )._sum.total ?? 0;

async function findRevenueDrop({ branchId, today }: Period): Promise<Anomaly[]> {
  const yesterday = addDays(today, -1);
  const samples = Array.from({ length: BASELINE_DAYS / RECENT_DAYS }, (_, week) =>
    addDays(yesterday, -(week + 1) * RECENT_DAYS),
  );
  const [revenue, ...amounts] = await Promise.all(
    [yesterday, ...samples].map((date) => sumRevenue(branchId, date, date)),
  );
  const history = new Map(samples.map((date, index) => [date, amounts[index] ?? 0]));
  const firstDate = samples.filter((date) => history.get(date)).at(-1) ?? null;
  const usual = forecastQuantity(history, yesterday, firstDate, addDays(yesterday, -1));
  if (!usual || revenue! >= usual * LIMITS.revenueRatio) return [];
  return [
    {
      kind: 'REVENUE_DROP',
      severity: revenue! < usual * LIMITS.revenueCriticalRatio ? 'CRITICAL' : 'WARNING',
      detail: `Hôm qua thu ${formatCurrency(revenue!)}, thấp hơn ${formatPercent(1 - revenue! / usual)} so với cùng thứ các tuần trước`,
      link: '/dashboard/reports?tab=sales',
    },
  ];
}

async function findStockLoss({ branchId, recent }: Period): Promise<Anomaly[]> {
  const [row] = await prisma.$queryRaw<NumericRow<'loss' | 'used'>[]>`
    SELECT -SUM(CASE WHEN t.movement IN ('DAMAGED', 'EXPIRED', 'STOCKTAKE') THEN t.value ELSE 0 END) AS loss,
      -SUM(CASE WHEN t.movement IN ('SALE', 'REMAKE') THEN t.value ELSE 0 END) AS used
    FROM stock_transactions t JOIN warehouses w ON w.id = t.warehouse_id
    WHERE w.branch_id = ${branchId} AND t.created_at BETWEEN ${recent.gte} AND ${recent.lte}`;
  const loss = Number(row?.loss ?? 0);
  const used = Number(row?.used ?? 0);
  if (loss < LIMITS.stockLossAmount || loss < used * LIMITS.stockLossRate) return [];
  return [
    {
      kind: 'STOCK_LOSS',
      severity: loss > used * LIMITS.stockLossRate * 3 ? 'CRITICAL' : 'WARNING',
      detail: `7 ngày qua mất ${formatCurrency(loss)} do hỏng, hết hạn và lệch kiểm kê, trong khi dùng để bán ${formatCurrency(used)}`,
      link: '/dashboard/inventory?tab=report',
    },
  ];
}

async function findStaffCancellations({ branchId, recent }: Period): Promise<Anomaly[]> {
  const rows = await prisma.$queryRaw<({ name: string } & NumericRow<'cases'>)[]>`
    SELECT u.full_name AS name, COUNT(*) AS cases
    FROM order_status_logs l
    JOIN orders o ON o.id = l.order_id
    JOIN users u ON u.id = l.changed_by_id
    WHERE o.branch_id = ${branchId} AND l.to_status = 'CANCELLED'
      AND l.created_at BETWEEN ${recent.gte} AND ${recent.lte}
      AND (o.customer_id IS NULL OR o.customer_id <> l.changed_by_id)
    GROUP BY u.id, u.full_name HAVING cases >= ${LIMITS.staffCases}`;
  return rows.map(({ name, cases }) => ({
    kind: 'CANCELLATION',
    severity: Number(cases) >= LIMITS.staffCases * 2 ? 'CRITICAL' : 'WARNING',
    detail: `${name} đã hủy ${cases} đơn trong 7 ngày`,
    link: '/dashboard/orders?status=CANCELLED',
  }));
}

async function findRefunds({ branchId, recent, today }: Period): Promise<Anomaly[]> {
  const [refunds, revenue] = await Promise.all([
    prisma.payment.aggregate({
      where: { kind: 'REFUND', createdAt: recent, order: { branchId } },
      _sum: { amount: true },
      _count: true,
    }),
    sumRevenue(branchId, addDays(today, -RECENT_DAYS), today),
  ]);
  const amount = refunds._sum.amount ?? 0;
  if (refunds._count < LIMITS.staffCases || amount < revenue * LIMITS.refundRate) return [];
  return [
    {
      kind: 'REFUND',
      severity: amount > revenue * LIMITS.refundRate * 3 ? 'CRITICAL' : 'WARNING',
      detail: `7 ngày qua hoàn ${refunds._count} lần, tổng ${formatCurrency(amount)}`,
      link: '/dashboard/reports?tab=sales',
    },
  ];
}

async function findCashShortages({ branchId, recent }: Period): Promise<Anomaly[]> {
  const rows = await prisma.$queryRaw<({ name: string } & NumericRow<'sessions' | 'shortage'>)[]>`
    SELECT u.full_name AS name, COUNT(*) AS sessions, SUM(s.expected_cash - s.counted_cash) AS shortage
    FROM cash_sessions s JOIN users u ON u.id = s.cashier_id
    WHERE s.branch_id = ${branchId} AND s.closed_at BETWEEN ${recent.gte} AND ${recent.lte}
      AND s.counted_cash < s.expected_cash
    GROUP BY u.id, u.full_name HAVING shortage >= ${LIMITS.cashShortage}`;
  return rows.map(({ name, sessions, shortage }) => ({
    kind: 'CASH_SHORTAGE',
    severity: Number(shortage) >= LIMITS.cashShortageCritical ? 'CRITICAL' : 'WARNING',
    detail: `${name} thiếu ${formatCurrency(Number(shortage))} qua ${sessions} ca tiền trong 7 ngày`,
    link: '/dashboard/cashier?tab=history',
  }));
}

async function findSlowCooking({ branchId, recent, baseline }: Period): Promise<Anomaly[]> {
  const measure = async ({ gte, lte }: Period['recent']) => {
    const [row] = await prisma.$queryRaw<NumericRow<'minutes' | 'items'>[]>`
      SELECT AVG(TIMESTAMPDIFF(SECOND, i.started_at, i.finished_at)) / 60 AS minutes, COUNT(*) AS items
      FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.branch_id = ${branchId} AND i.started_at IS NOT NULL AND i.finished_at BETWEEN ${gte} AND ${lte}`;
    return { minutes: Number(row?.minutes ?? 0), items: Number(row?.items ?? 0) };
  };
  const [current, usual] = await Promise.all([measure(recent), measure(baseline)]);
  const hasSamples = current.items >= LIMITS.cookedItems && usual.items >= LIMITS.cookedItems;
  if (!hasSamples || current.minutes < usual.minutes * LIMITS.cookTimeRatio) return [];
  return [
    {
      kind: 'COOK_TIME',
      severity: 'WARNING',
      detail: `Trung bình ${Math.round(current.minutes)} phút một món, trước đó là ${Math.round(usual.minutes)} phút`,
      link: '/dashboard/kitchen',
    },
  ];
}

async function findLateness({ branchId, recent }: Period): Promise<Anomaly[]> {
  const rows = await prisma.$queryRaw<({ name: string } & NumericRow<'cases' | 'minutes'>)[]>`
    SELECT u.full_name AS name, COUNT(*) AS cases, SUM(r.late_minutes) AS minutes
    FROM attendance_records r
    JOIN shift_assignments a ON a.id = r.assignment_id
    JOIN shifts s ON s.id = a.shift_id
    JOIN schedules c ON c.id = s.schedule_id
    JOIN users u ON u.id = a.user_id
    WHERE c.branch_id = ${branchId} AND r.late_minutes > 0 AND s.starts_at BETWEEN ${recent.gte} AND ${recent.lte}
    GROUP BY u.id, u.full_name HAVING cases >= ${LIMITS.lateCases}`;
  return rows.map(({ name, cases, minutes }) => ({
    kind: 'LATENESS',
    severity: 'WARNING',
    detail: `${name} đi trễ ${cases} ca, tổng ${minutes} phút trong 7 ngày`,
    link: '/dashboard/attendance',
  }));
}

async function findLowRating({ branchId, recent }: Period): Promise<Anomaly[]> {
  const { _avg, _count } = await prisma.orderReview.aggregate({
    where: { branchId, createdAt: recent },
    _avg: { rating: true },
    _count: true,
  });
  const rating = _avg.rating ?? 0;
  if (_count < LIMITS.reviews || rating >= LIMITS.rating) return [];
  return [
    {
      kind: 'LOW_RATING',
      severity: rating < LIMITS.rating - 1 ? 'CRITICAL' : 'WARNING',
      detail: `Trung bình ${rating.toFixed(1)} sao từ ${_count} đánh giá trong 7 ngày`,
      link: '/dashboard/feedback?tab=reviews',
    },
  ];
}

const FINDERS = [
  findRevenueDrop,
  findCashShortages,
  findStockLoss,
  findStaffCancellations,
  findRefunds,
  findSlowCooking,
  findLateness,
  findLowRating,
];

export async function listAnomalies(auth: AuthContext, branchId: number): Promise<Anomaly[]> {
  assertBranchAccess(auth, branchId);
  const today = getStoreDate();
  const recentStart = addDays(today, -RECENT_DAYS);
  const period: Period = {
    branchId,
    today,
    recent: createScope(undefined, recentStart, today).range,
    baseline: createScope(undefined, addDays(recentStart, -BASELINE_DAYS), addDays(recentStart, -1)).range,
  };
  const anomalies = await Promise.all(FINDERS.map((find) => find(period)));
  return anomalies.flat().sort((left, right) => left.severity.localeCompare(right.severity));
}
