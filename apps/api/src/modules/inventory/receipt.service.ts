import {
  type StockReceipt,
  addDays,
  type documentQuerySchema,
  getStoreDate,
  roundQuantity,
  type stockReceiptSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertCanReview } from '../../lib/auth-context';
import { createDocumentCode } from '../../lib/document-code';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { recordSupplierPrice } from '../purchasing/supplier-price.service';
import {
  type ReviewInput,
  alreadyReviewed,
  assertSupplier,
  documentLink,
  getDocumentWhere,
  getReviewData,
  notifyApprovers,
  notifyReviewed,
} from './document.service';
import { itemReferenceSelect, personSelect, referenceSelect, toPerson } from './inventory.mapper';
import { getActiveItems, getItemUnits } from './item.service';
import { applyStockChanges } from './stock.engine';
import { getActiveWarehouse, getWarehouse } from './warehouse.policy';

type ReceiptInput = z.output<typeof stockReceiptSchema>;

const receiptInclude = {
  warehouse: referenceSelect,
  supplier: referenceSelect,
  purchaseOrder: { select: { id: true, code: true } },
  createdBy: personSelect,
  reviewedBy: personSelect,
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.StockReceiptInclude;

type ReceiptRecord = Prisma.StockReceiptGetPayload<{ include: typeof receiptInclude }>;

const toReceipt = (receipt: ReceiptRecord): StockReceipt => ({
  id: receipt.id,
  code: receipt.code,
  warehouse: receipt.warehouse,
  supplier: receipt.supplier,
  purchaseOrder: receipt.purchaseOrder,
  status: receipt.status,
  documentNo: receipt.documentNo,
  extraCost: receipt.extraCost,
  total: receipt.total,
  note: receipt.note,
  createdBy: toPerson(receipt.createdBy),
  reviewedBy: receipt.reviewedBy?.fullName ?? null,
  reviewNote: receipt.reviewNote,
  createdAt: receipt.createdAt.toISOString(),
  items: receipt.items.map((line) => ({
    item: line.item,
    unitName: line.unitName,
    factor: Number(line.factor),
    receivedQuantity: Number(line.receivedQuantity),
    acceptedQuantity: Number(line.acceptedQuantity),
    unitPrice: line.unitPrice,
    lotCode: line.lotCode,
    expiresOn: line.expiresOn,
    note: line.note,
  })),
});

export async function listReceipts(auth: AuthContext, query: z.output<typeof documentQuerySchema>) {
  const where = await getDocumentWhere(auth, query);
  const [receipts, total] = await Promise.all([
    prisma.stockReceipt.findMany({ where, include: receiptInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.stockReceipt.count({ where }),
  ]);
  return toPaginated(receipts.map(toReceipt), total, query);
}

async function resolveSource(input: ReceiptInput) {
  if (!input.purchaseOrderId) {
    if (input.supplierId) await assertSupplier(prisma, input.supplierId);
    return input.supplierId;
  }
  const order = await prisma.purchaseOrder.findUnique({
    where: { id: input.purchaseOrderId },
    include: { items: true },
  });
  if (!order || order.warehouseId !== input.warehouseId) throw conflict('Đơn đặt hàng không thuộc kho này');
  if (order.status === 'CANCELLED' || order.status === 'RECEIVED') throw conflict('Đơn đặt hàng đã kết thúc');
  input.items.forEach(({ itemId, unitName }, index) => {
    const line = order.items.find((item) => item.itemId === itemId);
    if (!line) throw invalidField(`items.${index}.itemId`, 'Mặt hàng không có trong đơn đặt');
    if (line.unitName !== unitName) throw invalidField(`items.${index}.unitName`, `Đơn đặt theo ${line.unitName}`);
  });
  return order.supplierId;
}

export async function createReceipt(auth: AuthContext, input: ReceiptInput) {
  await getActiveWarehouse(auth, input.warehouseId);
  const supplierId = await resolveSource(input);
  const items = await getActiveItems(
    prisma,
    input.items.map(({ itemId }) => itemId),
  );
  input.items.forEach(({ itemId, expiresOn, acceptedQuantity }, index) => {
    if (items.get(itemId)!.tracksExpiry && acceptedQuantity > 0 && !expiresOn) {
      throw invalidField(`items.${index}.expiresOn`, 'Nhập hạn sử dụng');
    }
    if (expiresOn && acceptedQuantity > 0 && expiresOn < getStoreDate()) {
      throw invalidField(`items.${index}.expiresOn`, 'Hàng đã hết hạn, hãy ghi vào phần không đạt');
    }
  });
  const factors = await getItemUnits(prisma, input.items);
  const { items: lines, ...data } = input;
  const goodsTotal = lines.reduce((sum, line) => sum + Math.round(line.acceptedQuantity * line.unitPrice), 0);
  const receipt = await prisma.stockReceipt.create({
    data: {
      ...data,
      supplierId,
      code: createDocumentCode('PN'),
      total: goodsTotal + data.extraCost,
      createdById: auth.userId,
      items: { create: lines.map((line, index) => ({ ...line, factor: factors[index]! })) },
    },
  });
  await notifyApprovers(auth, {
    warehouseId: receipt.warehouseId,
    title: 'Phiếu nhập kho chờ duyệt',
    body: `${receipt.code}, ${auth.fullName} lập`,
    link: documentLink('receipts'),
  });
  return { id: receipt.id, code: receipt.code };
}

function toStockChanges(receipt: ReceiptRecord) {
  const accepted = receipt.items.filter(({ acceptedQuantity }) => Number(acceptedQuantity) > 0);
  const goodsTotal = accepted.reduce((sum, line) => sum + Number(line.acceptedQuantity) * line.unitPrice, 0);
  return accepted.map((line) => {
    const quantity = roundQuantity(Number(line.acceptedQuantity) * Number(line.factor));
    const lineTotal = Number(line.acceptedQuantity) * line.unitPrice;
    const share = goodsTotal ? (receipt.extraCost * lineTotal) / goodsTotal : receipt.extraCost / accepted.length;
    return {
      itemId: line.itemId,
      quantity,
      movement: 'RECEIPT' as const,
      unitCost: (lineTotal + share) / quantity,
      lots: [{ code: line.lotCode, expiresOn: line.expiresOn, quantity }],
    };
  });
}

async function updatePurchaseOrder(tx: DbClient, receipt: ReceiptRecord) {
  if (!receipt.purchaseOrderId) return;
  await tx.$queryRaw`SELECT id FROM purchase_orders WHERE id = ${receipt.purchaseOrderId} FOR UPDATE`;
  for (const { itemId, acceptedQuantity } of receipt.items) {
    await tx.purchaseOrderItem.updateMany({
      where: { orderId: receipt.purchaseOrderId, itemId },
      data: { receivedQuantity: { increment: acceptedQuantity } },
    });
  }
  const lines = await tx.purchaseOrderItem.findMany({ where: { orderId: receipt.purchaseOrderId } });
  const isComplete = lines.every(({ quantity, receivedQuantity }) => Number(receivedQuantity) >= Number(quantity));
  const { count } = await tx.purchaseOrder.updateMany({
    where: { id: receipt.purchaseOrderId, status: { notIn: ['CANCELLED', 'RECEIVED'] } },
    data: isComplete ? { status: 'RECEIVED', receivedAt: new Date() } : { status: 'PARTIAL' },
  });
  if (count === 0) throw conflict('Đơn đặt hàng đã kết thúc, không nhập thêm được');
}

async function createInvoice(tx: DbClient, receipt: ReceiptRecord) {
  if (!receipt.supplierId || receipt.total === 0) return;
  const [supplier, warehouse] = await Promise.all([
    tx.supplier.findUniqueOrThrow({ where: { id: receipt.supplierId } }),
    tx.warehouse.findUniqueOrThrow({ where: { id: receipt.warehouseId } }),
  ]);
  const issuedOn = getStoreDate();
  await tx.supplierInvoice.create({
    data: {
      supplierId: supplier.id,
      receiptId: receipt.id,
      branchId: warehouse.branchId,
      invoiceNo: receipt.documentNo,
      amount: receipt.total,
      issuedOn,
      dueOn: addDays(issuedOn, supplier.paymentTermDays),
    },
  });
}

export async function reviewReceipt(auth: AuthContext, id: number, review: ReviewInput) {
  const target = await prisma.stockReceipt.findUnique({ where: { id }, select: { warehouseId: true } });
  if (!target) throw notFound('Không tìm thấy phiếu nhập');
  await getWarehouse(auth, target.warehouseId);
  const receipt = await prisma.$transaction(async (tx) => {
    const { count } = await tx.stockReceipt.updateMany({
      where: { id, status: 'PENDING' },
      data: getReviewData(auth, review),
    });
    if (count === 0) throw alreadyReviewed();
    const record = await tx.stockReceipt.findUniqueOrThrow({ where: { id }, include: receiptInclude });
    assertCanReview(auth, record.createdById);
    if (review.isApproved) {
      await updatePurchaseOrder(tx, record);
      const applied = await applyStockChanges(
        tx,
        { warehouseId: record.warehouseId, reference: record.code, actorId: auth.userId },
        toStockChanges(record),
      );
      for (const { itemId, unitCost } of applied) {
        await tx.inventoryItem.update({ where: { id: itemId }, data: { referenceCost: unitCost } });
      }
      if (record.supplierId) {
        for (const line of record.items) await recordSupplierPrice(tx, record.supplierId, line, record.code);
      }
      await createInvoice(tx, record);
    }
    await recordAudit(tx, auth, {
      action: review.isApproved ? 'stock_receipt.approve' : 'stock_receipt.reject',
      entity: 'stock_receipt',
      entityId: id,
      after: { code: record.code, total: record.total, note: review.note },
    });
    return record;
  });
  await notifyReviewed(auth, { ...receipt, link: documentLink('receipts') }, review);
}
