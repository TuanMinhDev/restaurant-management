import {
  EXPIRY_NOTICE_DAYS,
  OPEN_PURCHASE_ORDER_STATUSES,
  STOCK_ALERTS,
  type StockAlert,
  type StockLevel,
  type StockLot,
  type StockSummary,
  addDays,
  getStoreDate,
  roundQuantity,
  type stockLevelSchema,
  type stockQuerySchema,
  type stockTransactionQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { getDateFilter } from '../../lib/date-filter';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { getReservedQuantities } from '../recipes/consumption.service';
import { itemReferenceSelect, toItemReference } from './inventory.mapper';
import { getWarehouse } from './warehouse.policy';

interface AlertInput {
  quantity: number;
  minQuantity: number;
  maxQuantity: number;
  nextExpiry: string | null;
}

function getStockAlerts({ quantity, minQuantity, maxQuantity, nextExpiry }: AlertInput, today = getStoreDate()) {
  const alerts: StockAlert[] = [];
  if (quantity < 0) alerts.push('NEGATIVE');
  else if (quantity === 0 && minQuantity > 0) alerts.push('OUT');
  else if (quantity < minQuantity) alerts.push('LOW');
  if (nextExpiry && nextExpiry < today) alerts.push('EXPIRED');
  else if (nextExpiry && nextExpiry <= addDays(today, EXPIRY_NOTICE_DAYS)) alerts.push('EXPIRING');
  if (maxQuantity > 0 && quantity > maxQuantity) alerts.push('OVER');
  return alerts;
}

async function getIncomingQuantities(warehouseId: number) {
  const [orders, transfers] = await Promise.all([
    prisma.purchaseOrderItem.findMany({
      where: { order: { warehouseId, status: { in: OPEN_PURCHASE_ORDER_STATUSES } } },
    }),
    prisma.stockTransferItem.findMany({ where: { transfer: { toWarehouseId: warehouseId, status: 'IN_TRANSIT' } } }),
  ]);
  const incoming = new Map<number, number>();
  const add = (itemId: number, quantity: number) =>
    incoming.set(itemId, roundQuantity((incoming.get(itemId) ?? 0) + Math.max(quantity, 0)));
  orders.forEach(({ itemId, quantity, receivedQuantity, factor }) =>
    add(itemId, (Number(quantity) - Number(receivedQuantity)) * Number(factor)),
  );
  transfers.forEach(({ itemId, shippedQuantity }) => add(itemId, Number(shippedQuantity)));
  return incoming;
}

export async function loadStockLevels(warehouseId: number): Promise<(StockLevel & { categoryId: number })[]> {
  const [balances, expiries, reservedBy, incomingBy] = await Promise.all([
    prisma.stockBalance.findMany({
      where: { warehouseId, OR: [{ item: { isActive: true } }, { quantity: { not: 0 } }] },
      include: { item: { include: { category: true } } },
      orderBy: { item: { name: 'asc' } },
    }),
    prisma.stockLot.groupBy({
      by: ['itemId'],
      where: { warehouseId, quantity: { gt: 0 }, expiresOn: { not: null } },
      _min: { expiresOn: true },
    }),
    getReservedQuantities(warehouseId),
    getIncomingQuantities(warehouseId),
  ]);
  const expiryByItem = new Map(expiries.map(({ itemId, _min }) => [itemId, _min.expiresOn]));
  return balances.map((balance) => {
    const quantity = Number(balance.quantity);
    const averageCost = Number(balance.averageCost);
    const reserved = roundQuantity(reservedBy.get(balance.itemId) ?? 0);
    const limits = { minQuantity: Number(balance.minQuantity), maxQuantity: Number(balance.maxQuantity) };
    const nextExpiry = expiryByItem.get(balance.itemId) ?? null;
    return {
      item: toItemReference(balance.item),
      categoryId: balance.item.categoryId,
      categoryName: balance.item.category.name,
      quantity,
      reserved,
      available: roundQuantity(quantity - reserved),
      incoming: incomingBy.get(balance.itemId) ?? 0,
      averageCost,
      value: Math.round(Math.max(quantity, 0) * averageCost),
      ...limits,
      location: balance.location,
      nextExpiry,
      alerts: getStockAlerts({ quantity, ...limits, nextExpiry }),
    };
  });
}

export async function listStock(auth: AuthContext, query: z.output<typeof stockQuerySchema>) {
  await getWarehouse(auth, query.warehouseId);
  const search = query.search?.toLowerCase() ?? '';
  const levels = (await loadStockLevels(query.warehouseId)).filter(
    ({ item, categoryId, alerts }) =>
      (!query.categoryId || categoryId === query.categoryId) &&
      (!query.alert || alerts.includes(query.alert)) &&
      `${item.code} ${item.name}`.toLowerCase().includes(search),
  );
  const { skip, take } = toPageArgs(query);
  return toPaginated(levels.slice(skip, skip + take), levels.length, query);
}

export async function getStockSummary(auth: AuthContext, warehouseId: number): Promise<StockSummary> {
  await getWarehouse(auth, warehouseId);
  const levels = await loadStockLevels(warehouseId);
  const countAlert = (alert: StockAlert) => levels.filter(({ alerts }) => alerts.includes(alert)).length;
  return {
    value: levels.reduce((sum, { value }) => sum + value, 0),
    itemCount: levels.filter(({ quantity }) => quantity > 0).length,
    alertCounts: Object.fromEntries(
      STOCK_ALERTS.map((alert) => [alert, countAlert(alert)]),
    ) as StockSummary['alertCounts'],
  };
}

export async function listLots(auth: AuthContext, warehouseId: number, itemId: number): Promise<StockLot[]> {
  await getWarehouse(auth, warehouseId);
  const lots = await prisma.stockLot.findMany({
    where: { warehouseId, itemId, quantity: { gt: 0 } },
    orderBy: [{ expiresOn: { sort: 'asc' } }, { receivedAt: 'asc' }],
  });
  return lots.map(({ id, code, expiresOn, quantity, receivedAt }) => ({
    id,
    code,
    expiresOn,
    quantity: Number(quantity),
    receivedAt: receivedAt.toISOString(),
  }));
}

export async function updateStockLevel(
  auth: AuthContext,
  warehouseId: number,
  itemId: number,
  input: z.output<typeof stockLevelSchema>,
) {
  await getWarehouse(auth, warehouseId);
  const key = { warehouseId_itemId: { warehouseId, itemId } };
  const before = await prisma.stockBalance.findUnique({ where: key });
  if (!before) throw notFound('Kho không có mặt hàng này');
  await prisma.stockBalance.update({ where: key, data: input });
  await recordAudit(prisma, auth, {
    action: 'stock.level',
    entity: 'inventory_item',
    entityId: itemId,
    before: { minQuantity: Number(before.minQuantity), maxQuantity: Number(before.maxQuantity) },
    after: { warehouseId, ...input },
  });
}

export async function listStockTransactions(auth: AuthContext, query: z.output<typeof stockTransactionQuerySchema>) {
  await getWarehouse(auth, query.warehouseId);
  const where = {
    warehouseId: query.warehouseId,
    itemId: query.itemId,
    movement: query.movement,
    createdAt: getDateFilter(query.from, query.to),
  };
  const [transactions, total] = await Promise.all([
    prisma.stockTransaction.findMany({
      where,
      include: { item: itemReferenceSelect, actor: { select: { fullName: true } } },
      orderBy: { id: 'desc' },
      ...toPageArgs(query),
    }),
    prisma.stockTransaction.count({ where }),
  ]);
  const items = transactions.map((transaction) => ({
    id: transaction.id,
    item: transaction.item,
    movement: transaction.movement,
    quantity: Number(transaction.quantity),
    value: transaction.value,
    balanceAfter: Number(transaction.balanceAfter),
    reference: transaction.reference,
    note: transaction.note,
    actor: transaction.actor.fullName,
    createdAt: transaction.createdAt.toISOString(),
  }));
  return toPaginated(items, total, query);
}
