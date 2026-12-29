import type { OrderStatus } from '@restaurant/shared';
import type { Order, Prisma } from '../../generated/prisma/client';
import { releaseBenefits } from '../promotions/benefit.service';
import { grantOrderStamps } from '../promotions/gift.service';
import { grantOrderPoints } from '../promotions/loyalty.service';
import { notifyOrderStatus } from './order.events';

const getTimestamps = (status: OrderStatus) => {
  if (status === 'CONFIRMED') return { confirmedAt: new Date() };
  if (status === 'COMPLETED') return { completedAt: new Date() };
  return {};
};

interface TransitionOptions {
  actorId: number;
  note?: string;
  data?: Prisma.OrderUncheckedUpdateInput;
}

export async function transitionOrder(
  tx: Prisma.TransactionClient,
  order: Order,
  status: OrderStatus,
  { actorId, note, data }: TransitionOptions,
) {
  const updated = await tx.order.update({
    where: { id: order.id },
    data: { ...data, ...getTimestamps(status), status },
  });
  await tx.orderStatusLog.create({
    data: { orderId: order.id, fromStatus: order.status, toStatus: status, note, changedById: actorId },
  });
  if (status === 'COMPLETED') {
    await grantOrderPoints(tx, updated);
    await grantOrderStamps(tx, updated);
  }
  if (status === 'CANCELLED') await releaseBenefits(tx, updated);
  return { order: updated, recipients: await notifyOrderStatus(tx, updated, actorId) };
}
