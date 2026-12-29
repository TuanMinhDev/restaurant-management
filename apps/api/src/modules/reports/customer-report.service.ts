import { type CustomerReport, getLoyaltyTier, type overviewQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { getTierPeriodStart } from '../promotions/loyalty.service';
import { type NumericRow, createScope, soldCondition, soldWhere } from './report.scope';

const TOP_LIMIT = 10;

export async function getCustomerReport(
  auth: AuthContext,
  { branchId, from, to }: z.output<typeof overviewQuerySchema>,
): Promise<CustomerReport> {
  const scope = createScope(getBranchFilter(auth, branchId), from, to);
  const { branches, range } = scope;
  const sold = soldWhere(scope);
  const [buyers, guestOrders, reviews, vouchers, points, reservations, complaints] = await Promise.all([
    prisma.$queryRaw<({ id: number; name: string } & NumericRow<'orders' | 'revenue' | 'earlier' | 'yearly'>)[]>`
      SELECT u.id, u.full_name AS name, sales.orders, sales.revenue,
        (SELECT COUNT(*) FROM orders p WHERE p.customer_id = u.id AND p.status = 'COMPLETED'
          AND p.payment_status = 'PAID' AND p.completed_at < ${range.gte}) AS earlier,
        (SELECT COALESCE(SUM(y.total), 0) FROM orders y WHERE y.customer_id = u.id AND y.status = 'COMPLETED'
          AND y.payment_status = 'PAID' AND y.completed_at >= ${getTierPeriodStart()}) AS yearly
      FROM (
        SELECT o.customer_id, COUNT(*) AS orders, SUM(o.total) AS revenue
        FROM orders o WHERE ${soldCondition(scope)} AND o.customer_id IS NOT NULL GROUP BY o.customer_id
      ) sales JOIN users u ON u.id = sales.customer_id
      ORDER BY sales.revenue DESC`,
    prisma.order.count({ where: { ...sold, customerId: null } }),
    prisma.orderReview.aggregate({
      where: { branchId: branches, createdAt: range },
      _avg: { rating: true },
      _count: true,
    }),
    prisma.voucherRedemption.aggregate({
      where: { releasedAt: null, order: sold },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.loyaltyTransaction.groupBy({
      by: ['kind'],
      where: { createdAt: range, order: { branchId: branches } },
      _sum: { points: true },
    }),
    prisma.reservation.groupBy({
      by: ['status'],
      where: { branchId: branches, startsAt: range, isWaitlist: false },
      _count: true,
    }),
    prisma.complaint.groupBy({ by: ['kind'], where: { branchId: branches, createdAt: range }, _count: true }),
  ]);
  const sumPoints = (...kinds: (typeof points)[number]['kind'][]) =>
    points.filter(({ kind }) => kinds.includes(kind)).reduce((sum, row) => sum + (row._sum.points ?? 0), 0);
  const countReservations = (status: (typeof reservations)[number]['status']) =>
    reservations.find((row) => row.status === status)?._count ?? 0;
  const newCustomers = buyers.filter(({ earlier }) => Number(earlier) === 0).length;
  return {
    newCustomers,
    buyingCustomers: buyers.length,
    returningCustomers: buyers.length - newCustomers,
    guestOrders,
    averageRating: reviews._avg.rating === null ? null : Math.round(reviews._avg.rating * 10) / 10,
    reviewCount: reviews._count,
    voucherOrders: vouchers._count,
    voucherDiscount: vouchers._sum.amount ?? 0,
    pointsEarned: sumPoints('EARN', 'REVOKE'),
    pointsUsed: Math.abs(sumPoints('REDEEM', 'RETURN')),
    reservations: {
      total: reservations.reduce((sum, row) => sum + row._count, 0),
      seated: countReservations('SEATED'),
      cancelled: countReservations('CANCELLED'),
      noShow: countReservations('NO_SHOW'),
    },
    complaints: complaints.map(({ kind, _count }) => ({ kind, count: _count })),
    topCustomers: buyers.slice(0, TOP_LIMIT).map(({ id, name, orders, revenue, yearly }) => ({
      customer: { id, name },
      tier: getLoyaltyTier(Number(yearly)),
      orders: Number(orders),
      revenue: Number(revenue),
    })),
  };
}
