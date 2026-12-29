import {
  type CustomerDetail,
  type CustomerSummary,
  LOYALTY_TIERS,
  TIER_RULES,
  type customerQuerySchema,
  getLoyaltyTier,
  type personalVoucherSchema,
  type pointAdjustmentSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { toIso } from '../../lib/iso-date';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { complaintInclude, toComplaint } from '../feedback/complaint.service';
import { reviewInclude, toReview } from '../feedback/review.service';
import { notify } from '../notifications/notification.service';
import { orderSummaryInclude, toOrderSummary } from '../orders/order.mapper';
import { changePoints, findLoyaltyHistory, getTierPeriodStart } from '../promotions/loyalty.service';
import { createPersonalVoucher } from '../promotions/personal-voucher';
import { toManagedVoucher, voucherInclude } from '../promotions/voucher.service';

const RECENT_LIMIT = 10;
const FAVORITE_LIMIT = 5;
const REWARDS_LINK = '/rewards';

interface CustomerRow {
  id: number;
  name: string;
  phone: string;
  points: number | null;
  orderCount: bigint;
  yearlySpend: number | string | null;
  lastOrderAt: Date | null;
}

const customerSource = () => Prisma.sql`
  FROM users u
  JOIN user_roles ur ON ur.user_id = u.id
  JOIN roles r ON r.id = ur.role_id AND r.code = 'CUSTOMER'
  LEFT JOIN customer_profiles p ON p.user_id = u.id
  LEFT JOIN orders o ON o.customer_id = u.id AND o.status = 'COMPLETED' AND o.payment_status = 'PAID'`;

const customerColumns = () => Prisma.sql`
  u.id, u.full_name AS name, u.phone, p.points,
  COUNT(o.id) AS orderCount,
  COALESCE(SUM(CASE WHEN o.completed_at >= ${getTierPeriodStart()} THEN o.total END), 0) AS yearlySpend,
  MAX(o.completed_at) AS lastOrderAt`;

const toCustomer = (row: CustomerRow): CustomerSummary => {
  const yearlySpend = Number(row.yearlySpend ?? 0);
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    points: row.points ?? 0,
    tier: getLoyaltyTier(yearlySpend),
    orderCount: Number(row.orderCount),
    yearlySpend,
    lastOrderAt: toIso(row.lastOrderAt),
  };
};

function getTierCondition(tier: z.output<typeof customerQuerySchema>['tier']) {
  if (!tier) return Prisma.empty;
  const next = LOYALTY_TIERS[LOYALTY_TIERS.indexOf(tier) + 1];
  const upper = next ? Prisma.sql`AND yearlySpend < ${TIER_RULES[next].minSpend}` : Prisma.empty;
  return Prisma.sql`HAVING yearlySpend >= ${TIER_RULES[tier].minSpend} ${upper}`;
}

export async function listCustomers({ search, tier, ...page }: z.output<typeof customerQuerySchema>) {
  const pattern = `%${search ?? ''}%`;
  const condition = search ? Prisma.sql`WHERE u.full_name LIKE ${pattern} OR u.phone LIKE ${pattern}` : Prisma.empty;
  const grouped = Prisma.sql`
    SELECT ${customerColumns()} ${customerSource()} ${condition}
    GROUP BY u.id, u.full_name, u.phone, p.points ${getTierCondition(tier)}`;
  const { skip, take } = toPageArgs(page);
  const [rows, [count]] = await Promise.all([
    prisma.$queryRaw<CustomerRow[]>`${grouped} ORDER BY yearlySpend DESC, u.id DESC LIMIT ${take} OFFSET ${skip}`,
    prisma.$queryRaw<{ total: bigint }[]>`SELECT COUNT(*) AS total FROM (${grouped}) customers`,
  ]);
  return toPaginated(rows.map(toCustomer), Number(count?.total ?? 0), page);
}

async function findCustomer(id: number) {
  const [row] = await prisma.$queryRaw<CustomerRow[]>`
    SELECT ${customerColumns()} ${customerSource()} WHERE u.id = ${id} GROUP BY u.id, u.full_name, u.phone, p.points`;
  if (!row) throw notFound('Không tìm thấy khách hàng');
  return toCustomer(row);
}

export async function getCustomer(auth: AuthContext, id: number): Promise<CustomerDetail> {
  const customer = await findCustomer(id);
  const branchId = getBranchFilter(auth);
  const recent = { orderBy: { id: 'desc' as const }, take: RECENT_LIMIT };
  const [profile, loyalty, orders, reviews, complaints, vouchers, favorites] = await Promise.all([
    prisma.customerProfile.findUnique({ where: { userId: id } }),
    findLoyaltyHistory(id),
    prisma.order.findMany({ where: { customerId: id, branchId }, include: orderSummaryInclude, ...recent }),
    prisma.orderReview.findMany({ where: { customerId: id, branchId }, include: reviewInclude, ...recent }),
    prisma.complaint.findMany({ where: { customerId: id, branchId }, include: complaintInclude, ...recent }),
    prisma.voucher.findMany({ where: { customerId: id }, include: voucherInclude, ...recent }),
    prisma.orderItem.groupBy({
      by: ['productName'],
      where: { order: { customerId: id, branchId, status: 'COMPLETED' } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: FAVORITE_LIMIT,
    }),
  ]);
  return {
    ...customer,
    note: profile?.note ?? null,
    loyalty,
    orders: orders.map(toOrderSummary),
    reviews: reviews.map(toReview),
    complaints: complaints.map(toComplaint),
    vouchers: vouchers.map(toManagedVoucher),
    favoriteProducts: favorites.map(({ productName, _sum }) => ({ productName, quantity: _sum.quantity ?? 0 })),
  };
}

export async function saveCustomerNote(id: number, note: string | null) {
  await findCustomer(id);
  await prisma.customerProfile.upsert({ where: { userId: id }, create: { userId: id, note }, update: { note } });
}

export async function adjustPoints(
  auth: AuthContext,
  id: number,
  { points, reason }: z.output<typeof pointAdjustmentSchema>,
) {
  await findCustomer(id);
  await prisma.$transaction(async (tx) => {
    await changePoints(tx, { userId: id, kind: 'ADJUST', points, note: reason, createdById: auth.userId });
    await recordAudit(tx, auth, {
      action: 'customer.points',
      entity: 'customer',
      entityId: id,
      after: { points, reason },
    });
  });
  await notify({
    userIds: [id],
    title: points > 0 ? `Bạn được cộng ${points} điểm` : `Bạn bị trừ ${-points} điểm`,
    body: reason,
    link: REWARDS_LINK,
  });
}

export async function giveVoucher(
  auth: AuthContext,
  id: number,
  { amount, validDays, reason }: z.output<typeof personalVoucherSchema>,
) {
  await findCustomer(id);
  const code = await prisma.$transaction(async (tx) => {
    const voucher = await createPersonalVoucher(tx, {
      customerId: id,
      amount,
      validDays,
      name: reason,
      createdById: auth.userId,
    });
    await recordAudit(tx, auth, {
      action: 'customer.voucher',
      entity: 'customer',
      entityId: id,
      after: { code: voucher.code, amount, validDays, reason },
    });
    return voucher.code;
  });
  await notify({ userIds: [id], title: 'Bạn được tặng voucher', body: `Mã ${code}: ${reason}`, link: REWARDS_LINK });
  return { code };
}
