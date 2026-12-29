import type { KitchenTicket } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { Order, OrderItem, OrderStatus, Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { publishOrder } from '../orders/order.events';
import { lockOrder } from '../orders/order.repository';
import { transitionOrder } from '../orders/order-status';
import { consumeIngredients } from '../recipes/consumption.service';

const COOKABLE: OrderStatus[] = ['CONFIRMED', 'PREPARING'];
const VISIBLE: OrderStatus[] = [...COOKABLE, 'PREPARED'];

export async function listTickets(auth: AuthContext, branchId: number): Promise<KitchenTicket[]> {
  assertBranchAccess(auth, branchId);
  const orders = await prisma.order.findMany({
    where: { branchId, status: { in: VISIBLE } },
    include: {
      items: { include: { options: true, preparedBy: { select: { fullName: true } } }, orderBy: { id: 'asc' } },
      diningSession: { select: { table: { select: { name: true } } } },
    },
    orderBy: [{ confirmedAt: 'asc' }, { id: 'asc' }],
  });
  return orders.map((order) => ({
    orderId: order.id,
    code: order.code,
    queueNumber: order.queueNumber,
    isTakeaway: order.isTakeaway,
    type: order.type,
    deliveryPartner: order.deliveryPartner,
    tableName: order.diningSession?.table.name ?? null,
    note: order.note,
    confirmedAt: (order.confirmedAt ?? order.createdAt).toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      note: item.note,
      options: item.options.map(({ optionName }) => optionName),
      status: item.kitchenStatus,
      startedAt: item.startedAt?.toISOString() ?? null,
      preparedBy: item.preparedBy?.fullName ?? null,
      remakeCount: item.remakeCount,
      remakeReason: item.remakeReason,
    })),
  }));
}

type ItemsChange = (
  tx: Prisma.TransactionClient,
  items: OrderItem[],
  order: Order,
) => Promise<{
  getData: (item: OrderItem) => Prisma.OrderItemUncheckedUpdateInput;
  orderStatus: (hasPending: boolean) => OrderStatus;
  recipients?: number[];
}>;

async function changeItems(auth: AuthContext, orderId: number, where: Prisma.OrderItemWhereInput, change: ItemsChange) {
  const { order, recipients } = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, orderId);
    assertBranchAccess(auth, current.branchId);
    const items = await tx.orderItem.findMany({ where: { ...where, orderId }, orderBy: { id: 'asc' } });
    if (items.length === 0) throw itemChanged();
    const { getData, orderStatus, recipients: notified = [] } = await change(tx, items, current);
    await Promise.all(items.map((item) => tx.orderItem.update({ where: { id: item.id }, data: getData(item) })));
    const pending = await tx.orderItem.count({ where: { orderId, kitchenStatus: { not: 'DONE' } } });
    const status = orderStatus(pending > 0);
    if (status === current.status) return { order: current, recipients: notified };
    const result = await transitionOrder(tx, current, status, { actorId: auth.userId });
    return { ...result, recipients: [...result.recipients, ...notified] };
  });
  await publishOrder(order, recipients);
}

const itemChanged = () => conflict('Món vừa được cập nhật, hãy xem lại', 'ORDER_CHANGED');

const getExpectedStatus = (status: 'COOKING' | 'DONE') => (status === 'COOKING' ? 'QUEUED' : 'COOKING');

const moveItems =
  (auth: AuthContext, status: 'COOKING' | 'DONE'): ItemsChange =>
  async (tx, items, order) => {
    const expected = getExpectedStatus(status);
    if (items.some(({ kitchenStatus }) => kitchenStatus !== expected) || !COOKABLE.includes(order.status)) {
      throw itemChanged();
    }
    const orderStatus = (hasPending: boolean) => (hasPending ? 'PREPARING' : 'PREPARED');
    if (status === 'DONE') return { getData: () => ({ kitchenStatus: status, finishedAt: new Date() }), orderStatus };
    const { costs, recipients } = await consumeIngredients(tx, order, items, auth.userId);
    return {
      getData: ({ id }) => ({
        kitchenStatus: status,
        preparedById: auth.userId,
        startedAt: new Date(),
        ingredientCost: { increment: costs.get(id) ?? 0 },
      }),
      orderStatus,
      recipients,
    };
  };

async function findOrderId(itemId: number) {
  const item = await prisma.orderItem.findUnique({ where: { id: itemId }, select: { orderId: true } });
  if (!item) throw notFound('Không tìm thấy món');
  return item.orderId;
}

export const updateItemStatus = async (auth: AuthContext, itemId: number, status: 'COOKING' | 'DONE') =>
  changeItems(auth, await findOrderId(itemId), { id: itemId }, moveItems(auth, status));

export const updateTicketStatus = (auth: AuthContext, orderId: number, status: 'COOKING' | 'DONE') =>
  changeItems(auth, orderId, { kitchenStatus: getExpectedStatus(status) }, moveItems(auth, status));

export const remakeItem = async (auth: AuthContext, itemId: number, reason: string) =>
  changeItems(auth, await findOrderId(itemId), { id: itemId }, async (tx, [item], order) => {
    if (!item || item.kitchenStatus === 'QUEUED' || !VISIBLE.includes(order.status)) throw itemChanged();
    await recordAudit(tx, auth, {
      action: 'kitchen.remake',
      entity: 'order',
      entityId: order.id,
      after: { productName: item.productName, quantity: item.quantity, reason },
    });
    return {
      getData: () => ({
        kitchenStatus: 'QUEUED',
        startedAt: null,
        finishedAt: null,
        remakeCount: { increment: 1 },
        remakeReason: reason,
      }),
      orderStatus: () => 'PREPARING',
    };
  });
