import {
  type DeliveryPartner,
  ORDER_TYPES,
  PAYMENT_METHODS,
  type SalesFigures,
  type SalesReport,
  addDays,
  countDaysWithin,
  type overviewQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import {
  type NumericRow,
  type ReportScope,
  createScope,
  soldCondition,
  soldWhere,
  storeDay,
  storeHour,
} from './report.scope';

type FigureRow<Key> = { key: Key } & NumericRow<'orders' | 'revenue'>;

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const completedAt = Prisma.sql`o.completed_at`;

const toFigures = (row?: NumericRow<'orders' | 'revenue'>): SalesFigures => ({
  orders: Number(row?.orders ?? 0),
  revenue: Number(row?.revenue ?? 0),
});

const groupSales = <Key>(
  scope: ReportScope,
  key: Prisma.Sql,
  join = Prisma.empty,
  filter = Prisma.sql`TRUE`,
) => prisma.$queryRaw<FigureRow<Key>[]>`
  SELECT ${key} AS \`key\`, COUNT(*) AS orders, SUM(o.total) AS revenue
  FROM orders o ${join} WHERE ${soldCondition(scope)} AND ${filter} GROUP BY \`key\` ORDER BY revenue DESC`;

function getProductSales(scope: ReportScope) {
  return prisma.$queryRaw<({ name: string; category: string } & NumericRow<'quantity' | 'revenue' | 'cost'>)[]>`
    SELECT MAX(i.product_name) AS name, MAX(c.name) AS category, SUM(i.quantity) AS quantity,
      SUM(i.line_total) AS revenue, SUM(i.ingredient_cost) AS cost
    FROM order_items i
    JOIN orders o ON o.id = i.order_id
    JOIN products p ON p.id = i.product_id
    JOIN categories c ON c.id = p.category_id
    WHERE ${soldCondition(scope)} GROUP BY i.product_id ORDER BY revenue DESC`;
}

export async function getSalesReport(
  auth: AuthContext,
  { branchId, from, to }: z.output<typeof overviewQuerySchema>,
): Promise<SalesReport> {
  const branches = getBranchFilter(auth, branchId);
  const scope = createScope(branches, from, to);
  const days = countDaysWithin(from, to, from, to);
  const previousScope = createScope(branches, addDays(from, -days), addDays(from, -1));
  const { range } = scope;

  const [
    totals,
    previous,
    refunds,
    created,
    cancelledOrders,
    daily,
    hourly,
    types,
    partners,
    methods,
    branchRows,
    staff,
    products,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: soldWhere(scope),
      _sum: { total: true, subtotal: true, discountAmount: true, deliveryFee: true },
      _count: true,
    }),
    prisma.order.aggregate({ where: soldWhere(previousScope), _sum: { total: true }, _count: true }),
    prisma.payment.aggregate({
      where: { kind: 'REFUND', createdAt: range, order: { branchId: branches } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.order.count({ where: { branchId: branches, createdAt: range } }),
    prisma.order.count({ where: { branchId: branches, createdAt: range, status: 'CANCELLED' } }),
    groupSales<string>(scope, storeDay(completedAt)),
    groupSales<number>(scope, storeHour(completedAt)),
    groupSales<(typeof ORDER_TYPES)[number]>(scope, Prisma.sql`o.type`),
    groupSales<DeliveryPartner | null>(
      scope,
      Prisma.sql`o.delivery_partner`,
      undefined,
      Prisma.sql`o.type = 'DELIVERY'`,
    ),
    groupSales<(typeof PAYMENT_METHODS)[number]>(scope, Prisma.sql`o.payment_method`),
    groupSales<string>(scope, Prisma.sql`b.name`, Prisma.sql`JOIN branches b ON b.id = o.branch_id`),
    groupSales<string | null>(
      scope,
      Prisma.sql`CASE WHEN o.created_by_id = o.customer_id THEN NULL ELSE u.full_name END`,
      Prisma.sql`JOIN users u ON u.id = o.created_by_id`,
    ),
    getProductSales(scope),
  ]);

  const revenue = totals._sum.total ?? 0;
  return {
    summary: {
      revenue,
      orders: totals._count,
      subtotal: totals._sum.subtotal ?? 0,
      discounts: totals._sum.discountAmount ?? 0,
      deliveryFees: totals._sum.deliveryFee ?? 0,
      averageOrderValue: totals._count ? Math.round(revenue / totals._count) : 0,
      refunds: refunds._count,
      refundedAmount: refunds._sum.amount ?? 0,
      cancelledOrders,
      cancelRate: created ? cancelledOrders / created : 0,
    },
    previous: { orders: previous._count, revenue: previous._sum.total ?? 0 },
    daily: Array.from({ length: days }, (_, index) => {
      const date = addDays(from, index);
      return { date, ...toFigures(daily.find(({ key }) => key === date)) };
    }),
    hourly: HOURS.map((hour) => ({ hour, ...toFigures(hourly.find(({ key }) => Number(key) === hour)) })),
    byType: types.map((row) => ({ type: row.key, ...toFigures(row) })),
    byPartner: partners.map((row) => ({ partner: row.key, ...toFigures(row) })),
    byMethod: methods.map((row) => ({ method: row.key, ...toFigures(row) })),
    byBranch: branchRows.map((row) => ({ branchName: row.key, ...toFigures(row) })),
    byStaff: staff.map((row) => ({ staffName: row.key ?? 'Khách tự đặt', ...toFigures(row) })),
    products: products.map((row) => ({
      productName: row.name,
      categoryName: row.category,
      quantity: Number(row.quantity),
      revenue: Number(row.revenue),
      cost: Number(row.cost),
    })),
  };
}
