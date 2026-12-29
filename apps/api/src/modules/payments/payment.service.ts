import { revokeOrderStamps } from '../promotions/gift.service';
import { type confirmPaymentSchema, isOrderClosed } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Order, PaymentMethod, Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { lockOpenCashSession, requireCashSession } from '../cashier/cash-session.repository';
import { publishOrder } from '../orders/order.events';
import { lockOrder } from '../orders/order.repository';
import { revokeOrderPoints } from '../promotions/loyalty.service';

type PaymentInput = z.output<typeof confirmPaymentSchema>;

export async function chargeOrder(
  tx: Prisma.TransactionClient,
  auth: AuthContext,
  order: Order,
  { method, reference }: PaymentInput,
) {
  const cashSessionId = await getPaymentSession(tx, auth, order.branchId, method);
  await tx.payment.create({
    data: {
      orderId: order.id,
      kind: 'CHARGE',
      method,
      amount: order.total,
      reference,
      cashSessionId,
      createdById: auth.userId,
    },
  });
  await recordAudit(tx, auth, {
    action: 'payment.confirm',
    entity: 'order',
    entityId: order.id,
    after: { method, amount: order.total, reference },
  });
  return tx.order.update({ where: { id: order.id }, data: { paymentStatus: 'PAID', paymentMethod: method } });
}

const getPaymentSession = (tx: Prisma.TransactionClient, auth: AuthContext, branchId: number, method: PaymentMethod) =>
  method === 'CASH' ? requireCashSession(tx, branchId, auth.userId) : lockOpenCashSession(tx, branchId, auth.userId);

export async function confirmPayment(auth: AuthContext, orderId: number, input: PaymentInput) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, orderId);
    assertBranchAccess(auth, current.branchId);
    if (isOrderClosed(current.status) || current.paymentStatus !== 'UNPAID') {
      throw conflict('Đơn đã thanh toán hoặc đã kết thúc', 'ORDER_CHANGED');
    }
    return chargeOrder(tx, auth, current, input);
  });
  await publishOrder(order);
}

export async function refundPayment(auth: AuthContext, orderId: number, reason: string) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, orderId);
    assertBranchAccess(auth, current.branchId);
    if (!isOrderClosed(current.status) || current.paymentStatus !== 'PAID') {
      throw conflict('Chỉ hoàn tiền cho đơn đã thu tiền và đã hủy hoặc hoàn thành', 'ORDER_CHANGED');
    }
    const cashSessionId = await getPaymentSession(tx, auth, current.branchId, current.paymentMethod);
    await tx.payment.create({
      data: {
        orderId,
        cashSessionId,
        kind: 'REFUND',
        method: current.paymentMethod,
        amount: current.total,
        reason,
        createdById: auth.userId,
      },
    });
    await recordAudit(tx, auth, {
      action: 'payment.refund',
      entity: 'order',
      entityId: orderId,
      after: { amount: current.total, reason },
    });
    await revokeOrderPoints(tx, current);
    await revokeOrderStamps(tx, current);
    return tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'REFUNDED' } });
  });
  await publishOrder(order);
}
