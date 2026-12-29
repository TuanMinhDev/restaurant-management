import { type OrderQueue, type OrderStatus, type QueueEntry, getStoreDate, startOfStoreDay } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { Order } from '../../generated/prisma/client';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';

const CALLABLE: Partial<Record<Order['type'], OrderStatus[]>> = { COUNTER: ['PREPARED'], PICKUP: ['READY'] };
const OPEN: OrderStatus[] = ['CONFIRMED', 'PREPARING', 'PREPARED', 'PACKING', 'READY'];

export async function takeQueueNumber(tx: DbClient, branchId: number) {
  const serviceDate = getStoreDate();
  await tx.$executeRaw`
    INSERT INTO branch_queues (branch_id, service_date, last_number) VALUES (${branchId}, ${serviceDate}, 1)
    ON DUPLICATE KEY UPDATE last_number = last_number + 1`;
  const queue = await tx.branchQueue.findUniqueOrThrow({
    where: { branchId_serviceDate: { branchId, serviceDate } },
  });
  return queue.lastNumber;
}

export async function getOrderQueue(auth: AuthContext, branchId: number): Promise<OrderQueue> {
  assertBranchAccess(auth, branchId);
  const orders = await prisma.order.findMany({
    where: {
      branchId,
      type: { in: ['COUNTER', 'PICKUP'] },
      status: { in: OPEN },
      queueNumber: { not: null },
      createdAt: { gte: startOfStoreDay(getStoreDate()) },
    },
    orderBy: { queueNumber: 'asc' },
  });
  const isReady = ({ type, status }: Order) => CALLABLE[type]?.includes(status) ?? false;
  const toEntry = ({ id, code, queueNumber, type, customerName, paymentStatus }: Order): QueueEntry => ({
    orderId: id,
    code,
    queueNumber: queueNumber ?? 0,
    type,
    customerName,
    paymentStatus,
  });
  return {
    preparing: orders.filter((order) => !isReady(order)).map(toEntry),
    ready: orders.filter(isReady).map(toEntry),
  };
}
