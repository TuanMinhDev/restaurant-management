import type { Overview, overviewQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { type NumericRow, createScope, soldCondition, soldWhere, storeDay } from './report.scope';

const TOP_PRODUCT_LIMIT = 5;
const DAY_MS = 86_400_000;

function fillDays(from: string, to: string, revenueByDay: Map<string, number>) {
  const days = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.parse(from) + index * DAY_MS).toISOString().slice(0, 10);
    return { date, revenue: revenueByDay.get(date) ?? 0 };
  });
}

export async function getOverview(
  auth: AuthContext,
  { branchId, from, to }: z.output<typeof overviewQuerySchema>,
): Promise<Overview> {
  const scope = createScope(getBranchFilter(auth, branchId), from, to);
  const { branches: branchFilter, range } = scope;
  const isSold = soldCondition(scope);

  const [revenue, statuses, refunds, daily, products, branches] = await Promise.all([
    prisma.order.aggregate({ where: soldWhere(scope), _sum: { total: true }, _count: true }),
    prisma.order.groupBy({ by: ['status'], where: { branchId: branchFilter, createdAt: range }, _count: true }),
    prisma.payment.aggregate({
      where: { kind: 'REFUND', createdAt: range, order: { branchId: branchFilter } },
      _sum: { amount: true },
    }),
    prisma.$queryRaw<({ day: string } & NumericRow<'revenue'>)[]>`
      SELECT ${storeDay(Prisma.sql`o.completed_at`)} AS day, SUM(o.total) AS revenue
      FROM orders o WHERE ${isSold} GROUP BY day`,
    prisma.$queryRaw<({ name: string; imageUrl: string | null } & NumericRow<'quantity' | 'revenue'>)[]>`
      SELECT MAX(i.product_name) AS name,
        (SELECT p.image_url FROM products p WHERE p.id = i.product_id) AS imageUrl, SUM(i.quantity) AS quantity, SUM(i.line_total) AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE ${isSold} GROUP BY i.product_id ORDER BY quantity DESC LIMIT ${TOP_PRODUCT_LIMIT}`,
    prisma.$queryRaw<({ name: string } & NumericRow<'orders' | 'revenue'>)[]>`
      SELECT b.name AS name, COUNT(*) AS orders, SUM(o.total) AS revenue
      FROM orders o JOIN branches b ON b.id = o.branch_id
      WHERE ${isSold} GROUP BY b.id, b.name ORDER BY revenue DESC`,
  ]);

  const totalRevenue = revenue._sum.total ?? 0;
  return {
    revenue: totalRevenue,
    completedOrders: revenue._count,
    cancelledOrders: statuses.find(({ status }) => status === 'CANCELLED')?._count ?? 0,
    averageOrderValue: revenue._count ? Math.round(totalRevenue / revenue._count) : 0,
    refundedAmount: refunds._sum.amount ?? 0,
    statusCounts: statuses.map(({ status, _count }) => ({ status, count: _count })),
    dailyRevenue: fillDays(from, to, new Map(daily.map((row) => [row.day, Number(row.revenue)]))),
    topProducts: products.map((row) => ({
      productName: row.name,
      imageUrl: row.imageUrl,
      quantity: Number(row.quantity),
      revenue: Number(row.revenue),
    })),
    branchRevenue: branches.map((row) => ({
      branchName: row.name,
      orders: Number(row.orders),
      revenue: Number(row.revenue),
    })),
  };
}
