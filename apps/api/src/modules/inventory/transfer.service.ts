import {
  PERMISSIONS,
  type StockTransfer,
  roundQuantity,
  type stockTransferSchema,
  type transferLinesSchema,
  type transferQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma, TransferStatus } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertCanReview, can } from '../../lib/auth-context';
import { createDocumentCode } from '../../lib/document-code';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { notify } from '../notifications/notification.service';
import { documentLink } from './document.service';
import { itemReferenceSelect, personSelect, referenceSelect, toNumber, toPerson } from './inventory.mapper';
import { getActiveItems } from './item.service';
import { type LotQuantity, applyStockChanges } from './stock.engine';
import { findWarehouseUserIds, getAccessibleWarehouseIds, getActiveWarehouse, getWarehouse } from './warehouse.policy';

type TransferLines = z.output<typeof transferLinesSchema>;

const LINK = documentLink('transfers');

const transferInclude = {
  fromWarehouse: referenceSelect,
  toWarehouse: referenceSelect,
  requestedBy: personSelect,
  shippedBy: personSelect,
  receivedBy: personSelect,
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.StockTransferInclude;

type TransferRecord = Prisma.StockTransferGetPayload<{ include: typeof transferInclude }>;

const toTransfer = (auth: AuthContext, warehouseIds: Set<number>, transfer: TransferRecord): StockTransfer => ({
  id: transfer.id,
  code: transfer.code,
  fromWarehouse: transfer.fromWarehouse,
  toWarehouse: transfer.toWarehouse,
  status: transfer.status,
  reason: transfer.reason,
  closeNote: transfer.closeNote,
  requestedBy: toPerson(transfer.requestedBy),
  shippedBy: transfer.shippedBy?.fullName ?? null,
  receivedBy: transfer.receivedBy?.fullName ?? null,
  createdAt: transfer.createdAt.toISOString(),
  shippedAt: transfer.shippedAt?.toISOString() ?? null,
  receivedAt: transfer.receivedAt?.toISOString() ?? null,
  canShip:
    transfer.status === 'REQUESTED' &&
    can(auth, PERMISSIONS.INVENTORY_APPROVE) &&
    warehouseIds.has(transfer.fromWarehouseId),
  canReceive:
    transfer.status === 'IN_TRANSIT' &&
    can(auth, PERMISSIONS.INVENTORY_MANAGE) &&
    warehouseIds.has(transfer.toWarehouseId),
  items: transfer.items.map((line) => ({
    item: line.item,
    requestedQuantity: Number(line.requestedQuantity),
    shippedQuantity: toNumber(line.shippedQuantity),
    receivedQuantity: toNumber(line.receivedQuantity),
    unitCost: Number(line.unitCost),
  })),
});

export async function listTransfers(auth: AuthContext, query: z.output<typeof transferQuerySchema>) {
  const warehouseIds = await getAccessibleWarehouseIds(auth);
  const scope = query.warehouseId ? [query.warehouseId].filter((id) => warehouseIds.has(id)) : [...warehouseIds];
  const where: Prisma.StockTransferWhereInput = {
    status: query.status,
    OR: [{ fromWarehouseId: { in: scope } }, { toWarehouseId: { in: scope } }],
  };
  const [transfers, total] = await Promise.all([
    prisma.stockTransfer.findMany({ where, include: transferInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.stockTransfer.count({ where }),
  ]);
  return toPaginated(
    transfers.map((transfer) => toTransfer(auth, warehouseIds, transfer)),
    total,
    query,
  );
}

export async function createTransfer(auth: AuthContext, input: z.output<typeof stockTransferSchema>) {
  const accessible = await getAccessibleWarehouseIds(auth);
  if (!accessible.has(input.fromWarehouseId) && !accessible.has(input.toWarehouseId)) {
    throw invalidField('toWarehouseId', 'Bạn không phụ trách kho nào trong phiếu này');
  }
  const warehouses = await prisma.warehouse.count({
    where: { id: { in: [input.fromWarehouseId, input.toWarehouseId] }, isActive: true },
  });
  if (warehouses !== 2) throw conflict('Kho không tồn tại hoặc đã ngừng sử dụng');
  await getActiveItems(
    prisma,
    input.items.map(({ itemId }) => itemId),
  );
  const { items, ...data } = input;
  const transfer = await prisma.stockTransfer.create({
    data: {
      ...data,
      code: createDocumentCode('CK'),
      requestedById: auth.userId,
      items: { create: items.map(({ itemId, quantity }) => ({ itemId, requestedQuantity: quantity })) },
    },
    include: transferInclude,
  });
  const approvers = await findWarehouseUserIds(prisma, input.fromWarehouseId, PERMISSIONS.INVENTORY_APPROVE);
  await notify({
    userIds: approvers.filter((id) => id !== auth.userId),
    title: 'Yêu cầu chuyển kho mới',
    body: `${transfer.code}, ${transfer.fromWarehouse.name} đến ${transfer.toWarehouse.name}`,
    link: LINK,
  });
  return { id: transfer.id, code: transfer.code };
}

async function claimTransfer(
  tx: DbClient,
  id: number,
  from: TransferStatus,
  data: Prisma.StockTransferUncheckedUpdateManyInput,
) {
  const { count } = await tx.stockTransfer.updateMany({ where: { id, status: from }, data });
  if (count === 0) throw conflict('Phiếu chuyển đã đổi trạng thái, hãy tải lại', 'DOCUMENT_CHANGED');
  return tx.stockTransfer.findUniqueOrThrow({ where: { id }, include: transferInclude });
}

const findTarget = async (id: number) => {
  const transfer = await prisma.stockTransfer.findUnique({ where: { id } });
  if (!transfer) throw notFound('Không tìm thấy phiếu chuyển');
  return transfer;
};

function getLineQuantity(input: TransferLines, itemId: number) {
  const line = input.items.find((item) => item.itemId === itemId);
  if (!line) throw conflict('Danh sách hàng đã thay đổi, hãy tải lại', 'DOCUMENT_CHANGED');
  return line.quantity;
}

export async function shipTransfer(auth: AuthContext, id: number, input: TransferLines) {
  await getActiveWarehouse(auth, (await findTarget(id)).fromWarehouseId);
  if (input.items.every(({ quantity }) => quantity === 0))
    throw conflict('Nhập số lượng xuất của ít nhất một mặt hàng');
  const transfer = await prisma.$transaction(async (tx) => {
    const record = await claimTransfer(tx, id, 'REQUESTED', {
      status: 'IN_TRANSIT',
      shippedById: auth.userId,
      shippedAt: new Date(),
    });
    assertCanReview(auth, record.requestedById);
    const changes = await applyStockChanges(
      tx,
      { warehouseId: record.fromWarehouseId, reference: record.code, actorId: auth.userId },
      record.items.map(({ itemId }) => ({
        itemId,
        quantity: -getLineQuantity(input, itemId),
        movement: 'TRANSFER_OUT' as const,
        note: `Đến ${record.toWarehouse.name}`,
      })),
    );
    for (const line of record.items) {
      const change = changes.find(({ itemId }) => itemId === line.itemId);
      await tx.stockTransferItem.update({
        where: { id: line.id },
        data: {
          shippedQuantity: getLineQuantity(input, line.itemId),
          unitCost: change?.unitCost ?? 0,
          lots: (change?.lots ?? []) as unknown as Prisma.InputJsonValue,
        },
      });
    }
    await recordAudit(tx, auth, {
      action: 'stock_transfer.ship',
      entity: 'stock_transfer',
      entityId: id,
      after: { code: record.code, items: input.items },
    });
    return record;
  });
  const receivers = await findWarehouseUserIds(prisma, transfer.toWarehouseId, PERMISSIONS.INVENTORY_MANAGE);
  await notify({
    userIds: [transfer.requestedById, ...receivers].filter((userId) => userId !== auth.userId),
    title: 'Hàng chuyển kho đang đến',
    body: `${transfer.code} từ ${transfer.fromWarehouse.name}`,
    link: LINK,
  });
}

function splitLots(lots: LotQuantity[], received: number) {
  let remaining = received;
  const result: LotQuantity[] = [];
  for (const lot of lots) {
    const quantity = Math.min(lot.quantity, remaining);
    if (quantity > 0) result.push({ ...lot, quantity });
    remaining = roundQuantity(remaining - quantity);
  }
  if (remaining > 0) result.push({ code: null, expiresOn: null, quantity: remaining });
  return result;
}

export async function receiveTransfer(auth: AuthContext, id: number, input: TransferLines) {
  await getWarehouse(auth, (await findTarget(id)).toWarehouseId);
  const { transfer, hasDifference } = await prisma.$transaction(async (tx) => {
    const record = await claimTransfer(tx, id, 'IN_TRANSIT', {
      status: 'RECEIVED',
      receivedById: auth.userId,
      receivedAt: new Date(),
      closeNote: input.note,
    });
    const isDifferent = record.items.some(
      ({ itemId, shippedQuantity }) => getLineQuantity(input, itemId) !== Number(shippedQuantity),
    );
    record.items.forEach(({ itemId, shippedQuantity }, index) => {
      if (getLineQuantity(input, itemId) > Number(shippedQuantity)) {
        throw invalidField(`items.${index}.quantity`, 'Không được lớn hơn số đã xuất');
      }
    });
    if (isDifferent && !input.note) throw invalidField('note', 'Ghi lý do số nhận khác số xuất');
    await applyStockChanges(
      tx,
      { warehouseId: record.toWarehouseId, reference: record.code, actorId: auth.userId },
      record.items.map((line) => {
        const quantity = getLineQuantity(input, line.itemId);
        return {
          itemId: line.itemId,
          quantity,
          movement: 'TRANSFER_IN' as const,
          unitCost: Number(line.unitCost),
          lots: splitLots((line.lots ?? []) as unknown as LotQuantity[], quantity),
          note: `Từ ${record.fromWarehouse.name}`,
        };
      }),
    );
    for (const line of record.items) {
      await tx.stockTransferItem.update({
        where: { id: line.id },
        data: { receivedQuantity: getLineQuantity(input, line.itemId) },
      });
    }
    await recordAudit(tx, auth, {
      action: 'stock_transfer.receive',
      entity: 'stock_transfer',
      entityId: id,
      after: { code: record.code, items: input.items, note: input.note },
    });
    return { transfer: record, hasDifference: isDifferent };
  });
  const approvers = await findWarehouseUserIds(prisma, transfer.fromWarehouseId, PERMISSIONS.INVENTORY_APPROVE);
  await notify({
    userIds: approvers.filter((userId) => userId !== auth.userId),
    title: hasDifference ? 'Chuyển kho có chênh lệch' : 'Kho nhận đã xác nhận đủ hàng',
    body: input.note ? `${transfer.code}: ${input.note}`.slice(0, 255) : transfer.code,
    link: LINK,
  });
}

export async function closeTransfer(auth: AuthContext, id: number, reason: string) {
  const target = await findTarget(id);
  const isOwner = target.requestedById === auth.userId;
  if (!isOwner) await getWarehouse(auth, target.fromWarehouseId);
  if (!isOwner && !can(auth, PERMISSIONS.INVENTORY_APPROVE))
    throw conflict('Chỉ người yêu cầu hoặc quản lý kho xuất hủy được');
  const status = isOwner ? 'CANCELLED' : 'REJECTED';
  const transfer = await claimTransfer(prisma, id, 'REQUESTED', { status, closeNote: reason });
  await recordAudit(prisma, auth, {
    action: isOwner ? 'stock_transfer.cancel' : 'stock_transfer.reject',
    entity: 'stock_transfer',
    entityId: id,
    after: { code: transfer.code, reason },
  });
  if (!isOwner) {
    await notify({
      userIds: [transfer.requestedById],
      title: `Phiếu ${transfer.code} bị từ chối`,
      body: reason,
      link: LINK,
    });
  }
}
