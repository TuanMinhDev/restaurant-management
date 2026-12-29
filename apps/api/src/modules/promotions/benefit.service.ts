import {
  ORDER_TYPE_LABELS,
  type OrderType,
  POINT_VALUE,
  type PromotionPreview,
  TIER_RULES,
  calculateOrderTotal,
  formatCurrency,
  getDeliveryFee,
  getLoyaltyTier,
  getStoreDate,
  getVoucherDiscount,
  hasTier,
  type promotionPreviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Order, Voucher } from '../../generated/prisma/client';
import { invalidField } from '../../lib/app-error';
import { type AuthContext, can } from '../../lib/auth-context';
import { getActiveBranch } from '../branches/branch.service';
import { findCustomerByPhone } from '../customers/customer.lookup';
import { changePoints, getYearlySpend, lockPoints } from './loyalty.service';

export interface BenefitRequest {
  voucherCode: string | null;
  pointsUsed: number;
}

interface BenefitContext {
  branchId: number;
  type: OrderType;
  customerId: number | null;
  subtotal: number;
  deliveryFee: number;
}

const invalidVoucher = (message: string) => invalidField('voucherCode', message);

export async function lockBenefits(
  tx: DbClient,
  { voucherCode, pointsUsed }: BenefitRequest,
  customerId: number | null,
) {
  if (voucherCode) await tx.$queryRaw`SELECT id FROM vouchers WHERE code = ${voucherCode.toUpperCase()} FOR UPDATE`;
  if (customerId && (voucherCode || pointsUsed)) await lockPoints(tx, customerId);
}

async function assertCustomerCanUse(db: DbClient, voucher: Voucher, customerId: number | null) {
  const needsCustomer = voucher.customerId || voucher.isFirstOrder || voucher.minTier !== 'MEMBER';
  if (!customerId) {
    if (needsCustomer) throw invalidVoucher('Mã này chỉ dùng cho khách có tài khoản');
    return;
  }
  if (voucher.customerId && voucher.customerId !== customerId)
    throw invalidVoucher('Mã này không dành cho tài khoản này');
  const [usedCount, orderCount, spend] = await Promise.all([
    db.voucherRedemption.count({ where: { voucherId: voucher.id, customerId, releasedAt: null } }),
    voucher.isFirstOrder ? db.order.count({ where: { customerId, status: { not: 'CANCELLED' } } }) : 0,
    voucher.minTier === 'MEMBER' ? 0 : getYearlySpend(db, customerId),
  ]);
  if (usedCount >= voucher.perCustomerLimit) throw invalidVoucher('Bạn đã dùng hết số lần của mã này');
  if (orderCount > 0) throw invalidVoucher('Mã này chỉ dùng cho đơn đầu tiên');
  if (!hasTier(getLoyaltyTier(spend), voucher.minTier)) {
    throw invalidVoucher(`Mã này dành cho hạng ${TIER_RULES[voucher.minTier].label} trở lên`);
  }
}

async function findVoucher(db: DbClient, code: string, context: BenefitContext) {
  const voucher = await db.voucher.findUnique({ where: { code: code.toUpperCase() } });
  const today = getStoreDate();
  if (!voucher?.isActive) throw invalidVoucher('Mã không tồn tại hoặc đã ngừng dùng');
  if (today < voucher.startsOn) throw invalidVoucher(`Mã dùng được từ ngày ${voucher.startsOn}`);
  if (today > voucher.endsOn) throw invalidVoucher('Mã đã hết hạn');
  if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit)
    throw invalidVoucher('Mã đã hết lượt dùng');
  if (voucher.branchId && voucher.branchId !== context.branchId)
    throw invalidVoucher('Mã không áp dụng tại chi nhánh này');
  if (voucher.orderType && voucher.orderType !== context.type) {
    throw invalidVoucher(`Mã chỉ áp dụng cho đơn ${ORDER_TYPE_LABELS[voucher.orderType].toLowerCase()}`);
  }
  if (voucher.kind === 'FREE_SHIP' && context.deliveryFee === 0) throw invalidVoucher('Đơn này không có phí giao hàng');
  if (context.subtotal < voucher.minSubtotal) {
    throw invalidVoucher(`Đơn tối thiểu ${formatCurrency(voucher.minSubtotal)}`);
  }
  await assertCustomerCanUse(db, voucher, context.customerId);
  return voucher;
}

async function assertPoints(db: DbClient, pointsUsed: number, payable: number, customerId: number | null) {
  if (pointsUsed === 0) return;
  if (!customerId) throw invalidField('pointsUsed', 'Cần tài khoản khách hàng để dùng điểm');
  const profile = await db.customerProfile.findUnique({ where: { userId: customerId } });
  const balance = profile?.points ?? 0;
  if (pointsUsed > balance) throw invalidField('pointsUsed', `Bạn có ${balance} điểm`);
  const maximum = Math.floor(payable / POINT_VALUE);
  if (pointsUsed > maximum) throw invalidField('pointsUsed', `Đơn này dùng tối đa ${maximum} điểm`);
}

export async function resolveBenefits(
  db: DbClient,
  { voucherCode, pointsUsed }: BenefitRequest,
  context: BenefitContext,
) {
  const voucher = voucherCode ? await findVoucher(db, voucherCode, context) : null;
  const discountAmount = voucher ? getVoucherDiscount(voucher, context.subtotal, context.deliveryFee) : 0;
  await assertPoints(db, pointsUsed, context.subtotal + context.deliveryFee - discountAmount, context.customerId);
  return { voucher, discountAmount, pointsUsed };
}

export async function redeemVoucher(tx: DbClient, voucher: Voucher, order: Order, amount: number) {
  await tx.voucher.update({ where: { id: voucher.id }, data: { usedCount: { increment: 1 } } });
  await tx.voucherRedemption.create({
    data: { voucherId: voucher.id, orderId: order.id, customerId: order.customerId, amount },
  });
}

export async function applyBenefits(tx: DbClient, order: Order, voucher: Voucher | null) {
  if (voucher) await redeemVoucher(tx, voucher, order, order.discountAmount);
  if (order.pointsUsed && order.customerId) {
    await changePoints(tx, {
      userId: order.customerId,
      orderId: order.id,
      kind: 'REDEEM',
      points: -order.pointsUsed,
      note: `Đơn ${order.code}`,
    });
  }
}

export async function releaseBenefits(tx: DbClient, order: Order) {
  const redemption = await tx.voucherRedemption.findUnique({ where: { orderId: order.id } });
  if (redemption && !redemption.releasedAt) {
    await tx.voucherRedemption.update({ where: { id: redemption.id }, data: { releasedAt: new Date() } });
    await tx.voucher.update({ where: { id: redemption.voucherId }, data: { usedCount: { decrement: 1 } } });
  }
  if (order.pointsUsed && order.customerId) {
    await changePoints(tx, {
      userId: order.customerId,
      orderId: order.id,
      kind: 'RETURN',
      points: order.pointsUsed,
      note: `Hủy đơn ${order.code}`,
    });
  }
}

export async function previewBenefits(
  auth: AuthContext,
  {
    branchId,
    type,
    subtotal,
    voucherCode,
    pointsUsed,
    customerPhone,
    isStaffOrder,
  }: z.output<typeof promotionPreviewSchema>,
): Promise<PromotionPreview> {
  const branch = await getActiveBranch(prisma, branchId);
  const customer = customerPhone && can(auth, 'order.create') ? await findCustomerByPhone(prisma, customerPhone) : null;
  const isCustomerOrder = !isStaffOrder && (type === 'PICKUP' || type === 'DELIVERY');
  const deliveryFee = type === 'DELIVERY' ? getDeliveryFee(branch, subtotal) : 0;
  const { discountAmount } = await resolveBenefits(
    prisma,
    { voucherCode, pointsUsed },
    { branchId, type, subtotal, deliveryFee, customerId: customer?.id ?? (isCustomerOrder ? auth.userId : null) },
  );
  return {
    discountAmount,
    pointsUsed,
    pointsDiscount: pointsUsed * POINT_VALUE,
    deliveryFee,
    total: calculateOrderTotal({ subtotal, deliveryFee, discountAmount, pointsUsed }),
  };
}
