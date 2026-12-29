import { type StockMovement, formatQuantity, getStoreDate, roundQuantity } from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';

export interface LotDetails {
  code: string | null;
  expiresOn: string | null;
}

export interface LotQuantity extends LotDetails {
  quantity: number;
}

export interface StockChange {
  itemId: number;
  quantity: number;
  movement: StockMovement;
  unitCost?: number;
  lots?: LotQuantity[];
  lotId?: number | null;
  note?: string | null;
  orderItemId?: number;
}

export interface AppliedChange {
  itemId: number;
  orderItemId?: number;
  before: number;
  after: number;
  unitCost: number;
  value: number;
  lots: LotQuantity[];
}

interface StockContext {
  warehouseId: number;
  reference: string;
  actorId: number;
  allowNegative?: boolean;
}

interface LockedBalance {
  item_id: number;
  quantity: unknown;
  average_cost: unknown;
}

interface LockedLot {
  id: number;
  item_id: number;
  code: string | null;
  expires_on: string | null;
  quantity: unknown;
  received_at: Date;
}

type OpenLot = Omit<LockedLot, 'quantity'> & { quantity: number; isChanged: boolean };

interface Balance {
  quantity: number;
  averageCost: number;
}

const NO_EXPIRY = '9999-12-31';

export async function lockBalances(tx: DbClient, warehouseId: number, itemIds: number[]) {
  const ids = [...new Set(itemIds)].sort((first, second) => first - second);
  const select = () => tx.$queryRaw<LockedBalance[]>`
    SELECT item_id, quantity, average_cost FROM stock_balances
    WHERE warehouse_id = ${warehouseId} AND item_id IN (${Prisma.join(ids)}) ORDER BY item_id FOR UPDATE`;
  let rows = await select();
  if (rows.length < ids.length) {
    await tx.stockBalance.createMany({ data: ids.map((itemId) => ({ warehouseId, itemId })), skipDuplicates: true });
    rows = await select();
  }
  return new Map(
    rows.map((row) => [Number(row.item_id), { quantity: Number(row.quantity), averageCost: Number(row.average_cost) }]),
  );
}

async function lockLots(tx: DbClient, warehouseId: number, itemIds: number[]) {
  if (itemIds.length === 0) return new Map<number, OpenLot[]>();
  const rows = await tx.$queryRaw<LockedLot[]>`
    SELECT id, item_id, code, expires_on, quantity, received_at FROM stock_lots
    WHERE warehouse_id = ${warehouseId} AND item_id IN (${Prisma.join(itemIds)}) AND quantity > 0
    ORDER BY id FOR UPDATE`;
  const lots = rows.map((row) => ({ ...row, id: Number(row.id), quantity: Number(row.quantity), isChanged: false }));
  return Map.groupBy(lots, ({ item_id }) => Number(item_id));
}

function takeFromLots(openLots: OpenLot[], change: StockChange, itemName: string) {
  const today = getStoreDate();
  const prefersFresh = change.movement === 'SALE' || change.movement === 'REMAKE';
  const isExpired = (lot: OpenLot) => (prefersFresh && lot.expires_on && lot.expires_on < today ? 1 : 0);
  const lots = openLots
    .filter(({ id, quantity }) => quantity > 0 && (!change.lotId || id === change.lotId))
    .sort(
      (first, second) =>
        isExpired(first) - isExpired(second) ||
        (first.expires_on ?? NO_EXPIRY).localeCompare(second.expires_on ?? NO_EXPIRY) ||
        first.received_at.getTime() - second.received_at.getTime(),
    );
  let remaining = -change.quantity;
  const taken: LotQuantity[] = [];
  for (const lot of lots) {
    if (remaining <= 0) break;
    const quantity = Math.min(lot.quantity, remaining);
    remaining = roundQuantity(remaining - quantity);
    taken.push({ code: lot.code, expiresOn: lot.expires_on, quantity });
    lot.quantity = roundQuantity(lot.quantity - quantity);
    lot.isChanged = true;
  }
  if (change.lotId && remaining > 0) throw conflict(`Lô đã chọn của ${itemName} không đủ số lượng`, 'STOCK_SHORT');
  return taken;
}

async function saveLots(tx: DbClient, warehouseId: number, lots: OpenLot[]) {
  if (lots.length === 0) return;
  const rows = lots.map(({ id, item_id, quantity }) => Prisma.sql`(${id}, ${warehouseId}, ${item_id}, ${quantity})`);
  await tx.$executeRaw`
    INSERT INTO stock_lots (id, warehouse_id, item_id, quantity) VALUES ${Prisma.join(rows)}
    ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`;
}

async function saveBalances(tx: DbClient, warehouseId: number, balances: Map<number, Balance>, itemIds: number[]) {
  const now = new Date();
  const rows = [...new Set(itemIds)].map((itemId) => {
    const { quantity, averageCost } = balances.get(itemId)!;
    return Prisma.sql`(${warehouseId}, ${itemId}, ${quantity}, ${averageCost}, ${now})`;
  });
  await tx.$executeRaw`
    INSERT INTO stock_balances (warehouse_id, item_id, quantity, average_cost, updated_at) VALUES ${Prisma.join(rows)}
    ON DUPLICATE KEY UPDATE
      quantity = VALUES(quantity), average_cost = VALUES(average_cost), updated_at = VALUES(updated_at)`;
}

async function addToLots(tx: DbClient, warehouseId: number, change: StockChange, before: number) {
  let debt = Math.max(-before, 0);
  const incoming = change.lots ?? [{ code: null, expiresOn: null, quantity: change.quantity }];
  const added: LotQuantity[] = [];
  for (const lot of incoming) {
    const covered = Math.min(debt, lot.quantity);
    debt = roundQuantity(debt - covered);
    const quantity = roundQuantity(lot.quantity - covered);
    if (quantity > 0) added.push({ ...lot, quantity });
  }
  await tx.stockLot.createMany({ data: added.map((lot) => ({ ...lot, warehouseId, itemId: change.itemId })) });
  return incoming;
}

const getNewAverage = (before: number, average: number, quantity: number, unitCost: number) => {
  const onHand = Math.max(before, 0);
  return (onHand * average + quantity * unitCost) / (onHand + quantity);
};

export async function applyStockChanges(
  tx: DbClient,
  { warehouseId, reference, actorId, allowNegative = false }: StockContext,
  changes: StockChange[],
): Promise<AppliedChange[]> {
  const effective = changes
    .map((change) => ({ ...change, quantity: roundQuantity(change.quantity) }))
    .filter(({ quantity }) => quantity !== 0)
    .sort((first, second) => first.itemId - second.itemId);
  if (effective.length === 0) return [];
  const itemIds = effective.map(({ itemId }) => itemId);
  const balances = await lockBalances(tx, warehouseId, itemIds);
  const items = await tx.inventoryItem.findMany({ where: { id: { in: itemIds } } });
  const itemById = new Map(items.map((item) => [item.id, item]));
  const issued = effective.filter(({ quantity }) => quantity < 0).map(({ itemId }) => itemId);
  const openLots = await lockLots(tx, warehouseId, [...new Set(issued)]);

  const applied: AppliedChange[] = [];
  const transactions: Prisma.StockTransactionCreateManyInput[] = [];
  for (const change of effective) {
    const { itemId, quantity, movement, note, orderItemId } = change;
    const item = itemById.get(itemId)!;
    const { quantity: before, averageCost } = balances.get(itemId)!;
    const after = roundQuantity(before + quantity);
    if (quantity < 0 && after < 0 && !allowNegative) {
      throw conflict(`${item.name} chỉ còn ${formatQuantity(before, item.unit)}`, 'STOCK_SHORT');
    }
    const knownCost = averageCost || Number(item.referenceCost);
    const unitCost = quantity > 0 ? (change.unitCost ?? knownCost) : knownCost;
    const nextAverage = quantity > 0 ? getNewAverage(before, averageCost, quantity, unitCost) : averageCost;
    const lots =
      quantity > 0
        ? await addToLots(tx, warehouseId, change, before)
        : takeFromLots(openLots.get(itemId) ?? [], change, item.name);
    const value = Math.round(quantity * unitCost);
    const record = { warehouseId, itemId, movement, quantity, unitCost, value, balanceAfter: after, reference };
    transactions.push({ ...record, note, actorId });
    balances.set(itemId, { quantity: after, averageCost: nextAverage });
    applied.push({ itemId, orderItemId, before, after, unitCost, value, lots });
  }
  const changedLots = [...openLots.values()].flat().filter(({ isChanged }) => isChanged);
  await saveLots(tx, warehouseId, changedLots);
  await saveBalances(tx, warehouseId, balances, itemIds);
  await tx.stockTransaction.createMany({ data: transactions });
  return applied;
}
