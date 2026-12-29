import {
  SLOW_MOVING_DAYS,
  type StockMovement,
  type StockReport,
  endOfStoreDay,
  roundQuantity,
  startOfStoreDay,
  type stockReportQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { AuthContext } from '../../lib/auth-context';
import { toItemReference } from './inventory.mapper';
import { getWarehouse } from './warehouse.policy';

const DAY_MS = 86_400_000;
const OVERUSE_PERCENT = 5;
const WASTE: StockMovement[] = ['DAMAGED', 'EXPIRED', 'REMAKE'];
const USAGE: StockMovement[] = ['SALE', 'REMAKE', 'INTERNAL', 'TRANSFER_OUT'];

interface MovementSum {
  itemId: number;
  movement: StockMovement;
  quantity: number;
  value: number;
}

const sumOf = (sums: MovementSum[], key: 'quantity' | 'value') =>
  roundQuantity(sums.reduce((sum, item) => sum + item[key], 0));

export async function getStockReport(
  auth: AuthContext,
  { warehouseId, from, to }: z.output<typeof stockReportQuerySchema>,
): Promise<StockReport> {
  await getWarehouse(auth, warehouseId);
  const range = { gte: startOfStoreDay(from), lte: endOfStoreDay(to) };
  const [balances, openings, movements, lastUses, firstReceipts] = await Promise.all([
    prisma.stockBalance.findMany({
      where: { warehouseId },
      include: { item: true },
      orderBy: { item: { name: 'asc' } },
    }),
    prisma.stockTransaction.groupBy({
      by: ['itemId'],
      where: { warehouseId, createdAt: { lt: range.gte } },
      _sum: { quantity: true },
    }),
    prisma.stockTransaction.groupBy({
      by: ['itemId', 'movement'],
      where: { warehouseId, createdAt: range },
      _sum: { quantity: true, value: true },
    }),
    prisma.stockTransaction.groupBy({
      by: ['itemId'],
      where: { warehouseId, movement: { in: USAGE } },
      _max: { createdAt: true },
    }),
    prisma.stockTransaction.groupBy({ by: ['itemId'], where: { warehouseId }, _min: { createdAt: true } }),
  ]);
  const openingBy = new Map(openings.map(({ itemId, _sum }) => [itemId, Number(_sum.quantity)]));
  const lastUseBy = new Map(lastUses.map(({ itemId, _max }) => [itemId, _max.createdAt]));
  const firstBy = new Map(firstReceipts.map(({ itemId, _min }) => [itemId, _min.createdAt]));
  const sums = movements.map(({ itemId, movement, _sum }) => ({
    itemId,
    movement,
    quantity: Number(_sum.quantity),
    value: _sum.value ?? 0,
  }));
  const pick = (types: StockMovement[], itemId?: number) =>
    sums.filter((sum) => types.includes(sum.movement) && (!itemId || sum.itemId === itemId));

  const rows = balances.map(({ item, averageCost }) => {
    const openingQuantity = openingBy.get(item.id) ?? 0;
    const change = sumOf(
      sums.filter(({ itemId }) => itemId === item.id),
      'quantity',
    );
    const closingQuantity = roundQuantity(openingQuantity + change);
    return {
      item: toItemReference(item),
      openingQuantity,
      receivedQuantity: sumOf(pick(['RECEIPT'], item.id), 'quantity'),
      soldQuantity: -sumOf(pick(['SALE'], item.id), 'quantity'),
      wastedQuantity: -sumOf(pick(WASTE, item.id), 'quantity'),
      otherQuantity: sumOf(pick(['INTERNAL', 'SUPPLIER_RETURN', 'TRANSFER_IN', 'TRANSFER_OUT'], item.id), 'quantity'),
      adjustedQuantity: sumOf(pick(['STOCKTAKE'], item.id), 'quantity'),
      closingQuantity,
      closingValue: Math.round(Math.max(closingQuantity, 0) * Number(averageCost)),
    };
  });

  const slowSince = new Date(Date.now() - SLOW_MOVING_DAYS * DAY_MS);
  const slowMoving = balances
    .filter(({ itemId, quantity }) => {
      const lastUse = lastUseBy.get(itemId) ?? firstBy.get(itemId);
      return Number(quantity) > 0 && lastUse && lastUse < slowSince;
    })
    .map(({ item, quantity, averageCost }) => ({
      item: toItemReference(item),
      quantity: Number(quantity),
      value: Math.round(Number(quantity) * Number(averageCost)),
      lastUsedAt: lastUseBy.get(item.id)?.toISOString() ?? null,
    }))
    .sort((first, second) => second.value - first.value);

  const overused = rows
    .map(({ item, soldQuantity, wastedQuantity, adjustedQuantity }) => {
      const excessQuantity = roundQuantity(wastedQuantity - adjustedQuantity);
      return {
        item,
        standardQuantity: soldQuantity,
        excessQuantity,
        excessPercent: soldQuantity > 0 ? (excessQuantity / soldQuantity) * 100 : 0,
      };
    })
    .filter(({ excessPercent }) => excessPercent > OVERUSE_PERCENT)
    .sort((first, second) => second.excessPercent - first.excessPercent);

  return {
    rows: rows.filter(
      (row) => row.openingQuantity || row.closingQuantity || sums.some(({ itemId }) => itemId === row.item.id),
    ),
    receivedValue: sumOf(pick(['RECEIPT']), 'value'),
    soldValue: -sumOf(pick(['SALE']), 'value'),
    wastedValue: -sumOf(pick(WASTE), 'value'),
    adjustedValue: sumOf(pick(['STOCKTAKE']), 'value'),
    closingValue: rows.reduce((sum, { closingValue }) => sum + closingValue, 0),
    slowMoving,
    overused,
  };
}
