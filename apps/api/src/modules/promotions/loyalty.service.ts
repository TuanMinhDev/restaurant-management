import {
  LOYALTY_TIERS,
  type LoyaltyKind,
  type LoyaltySummary,
  TIER_PERIOD_DAYS,
  TIER_RULES,
  getEarnedPoints,
  getLoyaltyTier,
} from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { LoyaltyTransaction, Order } from '../../generated/prisma/client';
import { conflict, invalidField } from '../../lib/app-error';
import { ensureBirthdayGift } from './gift.service';

const DAY_MS = 86_400_000;
const HISTORY_LIMIT = 30;

export const getTierPeriodStart = () => new Date(Date.now() - TIER_PERIOD_DAYS * DAY_MS);

export async function getYearlySpend(db: DbClient, customerId: number) {
  const { _sum } = await db.order.aggregate({
    where: { customerId, status: 'COMPLETED', paymentStatus: 'PAID', completedAt: { gte: getTierPeriodStart() } },
    _sum: { total: true },
  });
  return _sum.total ?? 0;
}

export async function lockPoints(tx: DbClient, userId: number) {
  await tx.$executeRaw`INSERT IGNORE INTO customer_profiles (user_id, updated_at) VALUES (${userId}, NOW(3))`;
  const [row] = await tx.$queryRaw<{ points: number }[]>`
    SELECT points FROM customer_profiles WHERE user_id = ${userId} FOR UPDATE`;
  return row?.points ?? 0;
}

interface PointChange {
  userId: number;
  kind: LoyaltyKind;
  points: number;
  orderId?: number;
  note?: string;
  createdById?: number;
}

export async function changePoints(tx: DbClient, { points, userId, ...entry }: PointChange) {
  const current = await lockPoints(tx, userId);
  const balance = Math.max(current + points, 0);
  if (entry.kind === 'REDEEM' && current + points < 0) {
    throw conflict('Số điểm vừa thay đổi, hãy kiểm tra lại', 'POINTS_CHANGED');
  }
  if (entry.kind === 'ADJUST' && current + points < 0) {
    throw invalidField('points', `Khách chỉ có ${current} điểm`);
  }
  await tx.customerProfile.update({ where: { userId }, data: { points: balance } });
  await tx.loyaltyTransaction.create({ data: { ...entry, userId, points: balance - current, balance } });
}

export async function grantOrderPoints(tx: DbClient, order: Order) {
  if (!order.customerId) return;
  const spend = await getYearlySpend(tx, order.customerId);
  const points = getEarnedPoints(order.total, getLoyaltyTier(spend));
  if (points === 0) return;
  await changePoints(tx, {
    userId: order.customerId,
    orderId: order.id,
    kind: 'EARN',
    points,
    note: `Đơn ${order.code}`,
  });
}

export async function revokeOrderPoints(tx: DbClient, order: Order) {
  const earned = await tx.loyaltyTransaction.findUnique({
    where: { orderId_kind: { orderId: order.id, kind: 'EARN' } },
  });
  if (!earned) return;
  await changePoints(tx, {
    userId: earned.userId,
    orderId: order.id,
    kind: 'REVOKE',
    points: -earned.points,
    note: `Hoàn tiền đơn ${order.code}`,
  });
}

const toLoyaltyEntry = ({ id, kind, points, balance, note, createdAt }: LoyaltyTransaction) => ({
  id,
  kind,
  points,
  balance,
  note,
  createdAt: createdAt.toISOString(),
});

export const findLoyaltyHistory = async (userId: number) =>
  (await prisma.loyaltyTransaction.findMany({ where: { userId }, orderBy: { id: 'desc' }, take: HISTORY_LIMIT })).map(
    toLoyaltyEntry,
  );

export async function getLoyaltySummary(userId: number): Promise<LoyaltySummary> {
  await ensureBirthdayGift(userId);
  const [profile, yearlySpend, history] = await Promise.all([
    prisma.customerProfile.findUnique({ where: { userId } }),
    getYearlySpend(prisma, userId),
    findLoyaltyHistory(userId),
  ]);
  const tier = getLoyaltyTier(yearlySpend);
  const nextTier = LOYALTY_TIERS[LOYALTY_TIERS.indexOf(tier) + 1] ?? null;
  return {
    points: profile?.points ?? 0,
    stamps: profile?.stamps ?? 0,
    tier,
    yearlySpend,
    nextTier,
    amountToNextTier: nextTier ? TIER_RULES[nextTier].minSpend - yearlySpend : 0,
    history,
  };
}
