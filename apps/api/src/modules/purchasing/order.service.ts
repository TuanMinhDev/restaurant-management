import {
  OPEN_PURCHASE_ORDER_STATUSES,
  PERMISSIONS,
  type PurchaseOrder,
  type PurchaseOrderStatus,
  getStoreDate,
  type purchaseOrderActionSchema,
  type purchaseOrderQuerySchema,
  type purchaseOrderSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, can } from '../../lib/auth-context';
import { createDocumentCode } from '../../lib/document-code';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { assertSupplier } from '../inventory/document.service';
import { itemReferenceSelect, referenceSelect } from '../inventory/inventory.mapper';
import { getItemUnits } from '../inventory/item.service';
import { getActiveWarehouse, getWarehouse, getWarehouseFilter } from '../inventory/warehouse.policy';

type OrderInput = z.output<typeof purchaseOrderSchema>;

const orderInclude = {
  supplier: referenceSelect,
  warehouse: referenceSelect,
  request: { select: { id: true, code: true } },
  createdBy: { select: { fullName: true } },
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.PurchaseOrderInclude;

const toOrder = (order: Prisma.PurchaseOrderGetPayload<{ include: typeof orderInclude }>): PurchaseOrder => ({
  id: order.id,
  code: order.code,
  supplier: order.supplier,
  warehouse: order.warehouse,
  request: order.request,
  status: order.status,
  expectedOn: order.expectedOn,
  isLate:
    OPEN_PURCHASE_ORDER_STATUSES.includes(order.status) &&
    order.expectedOn !== null &&
    order.expectedOn < getStoreDate(),
  total: order.total,
  note: order.note,
  cancelReason: order.cancelReason,
  createdBy: order.createdBy.fullName,
  createdAt: order.createdAt.toISOString(),
  items: order.items.map((line) => ({
    item: line.item,
    unitName: line.unitName,
    factor: Number(line.factor),
    quantity: Number(line.quantity),
    receivedQuantity: Number(line.receivedQuantity),
    unitPrice: line.unitPrice,
  })),
});

export async function listPurchaseOrders(auth: AuthContext, query: z.output<typeof purchaseOrderQuerySchema>) {
  const where: Prisma.PurchaseOrderWhereInput = {
    warehouse: await getWarehouseFilter(auth, query.warehouseId),
    supplierId: query.supplierId,
    status: query.status,
  };
  const [orders, total] = await Promise.all([
    prisma.purchaseOrder.findMany({ where, include: orderInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.purchaseOrder.count({ where }),
  ]);
  return toPaginated(orders.map(toOrder), total, query);
}

async function assertRequest(auth: AuthContext, input: OrderInput) {
  if (!input.requestId) {
    if (!can(auth, PERMISSIONS.PURCHASE_APPROVE)) {
      throw forbidden('Hãy lập đề xuất mua hàng và chờ duyệt trước khi đặt');
    }
    return;
  }
  const request = await prisma.purchaseRequest.findUnique({ where: { id: input.requestId }, include: { items: true } });
  if (!request || request.warehouseId !== input.warehouseId) throw conflict('Đề xuất không thuộc kho này');
  if (request.status !== 'APPROVED' && request.status !== 'ORDERED') throw conflict('Đề xuất chưa được duyệt');
  input.items.forEach(({ itemId }, index) => {
    if (!request.items.some((line) => line.itemId === itemId)) {
      throw invalidField(`items.${index}.itemId`, 'Mặt hàng không có trong đề xuất');
    }
  });
}

export async function createPurchaseOrder(auth: AuthContext, input: OrderInput) {
  await getActiveWarehouse(auth, input.warehouseId);
  await assertSupplier(prisma, input.supplierId);
  await assertRequest(auth, input);
  const factors = await getItemUnits(prisma, input.items);
  const { items, ...data } = input;
  return prisma.$transaction(async (tx) => {
    const order = await tx.purchaseOrder.create({
      data: {
        ...data,
        code: createDocumentCode('DH'),
        total: items.reduce((sum, { quantity, unitPrice }) => sum + Math.round(quantity * unitPrice), 0),
        createdById: auth.userId,
        items: { create: items.map((line, index) => ({ ...line, factor: factors[index]! })) },
      },
    });
    if (input.requestId) {
      await tx.purchaseRequest.update({ where: { id: input.requestId }, data: { status: 'ORDERED' } });
    }
    await recordAudit(tx, auth, {
      action: 'purchase_order.create',
      entity: 'purchase_order',
      entityId: order.id,
      after: { code: order.code, total: order.total },
    });
    return { id: order.id, code: order.code };
  });
}

const ACTIONS: Record<
  z.output<typeof purchaseOrderActionSchema>['action'],
  { from: PurchaseOrderStatus[]; to: PurchaseOrderStatus; audit: string }
> = {
  CONFIRM: { from: ['ORDERED'], to: 'CONFIRMED', audit: 'purchase_order.confirm' },
  CLOSE: { from: ['PARTIAL'], to: 'RECEIVED', audit: 'purchase_order.close' },
  CANCEL: { from: ['ORDERED', 'CONFIRMED'], to: 'CANCELLED', audit: 'purchase_order.cancel' },
};

export async function runPurchaseOrderAction(
  auth: AuthContext,
  id: number,
  { action, reason }: z.output<typeof purchaseOrderActionSchema>,
) {
  const order = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!order) throw notFound('Không tìm thấy đơn đặt hàng');
  await getWarehouse(auth, order.warehouseId);
  const { from, to, audit } = ACTIONS[action];
  if (
    action !== 'CONFIRM' &&
    (await prisma.stockReceipt.count({ where: { purchaseOrderId: id, status: 'PENDING' } }))
  ) {
    throw conflict('Đơn còn phiếu nhập chờ duyệt, hãy xử lý phiếu trước');
  }
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.purchaseOrder.updateMany({
      where: { id, status: { in: from } },
      data: { status: to, cancelReason: reason, ...(action === 'CLOSE' && { receivedAt: new Date() }) },
    });
    if (count === 0) throw conflict('Đơn đặt hàng đã đổi trạng thái, hãy tải lại', 'DOCUMENT_CHANGED');
    await recordAudit(tx, auth, {
      action: audit,
      entity: 'purchase_order',
      entityId: id,
      before: { status: order.status },
      after: { status: to, reason },
    });
  });
}
