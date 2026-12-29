import { type PurchaseSuggestion, RESTOCK_COVER_DAYS, USAGE_WINDOW_DAYS, roundQuantity } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { AuthContext } from '../../lib/auth-context';
import { referenceSelect } from '../inventory/inventory.mapper';
import { loadStockLevels } from '../inventory/stock.service';
import { getWarehouse } from '../inventory/warehouse.policy';

const DAY_MS = 86_400_000;
const REORDER_DAYS = 3;

async function getDailyUsage(warehouseId: number) {
  const since = new Date(Date.now() - USAGE_WINDOW_DAYS * DAY_MS);
  const usages = await prisma.stockTransaction.groupBy({
    by: ['itemId'],
    where: { warehouseId, movement: { in: ['SALE', 'REMAKE', 'INTERNAL'] }, createdAt: { gte: since } },
    _sum: { quantity: true },
    _min: { createdAt: true },
  });
  return new Map(
    usages.map(({ itemId, _sum, _min }) => {
      const days = Math.max(1, Math.ceil((Date.now() - _min.createdAt!.getTime()) / DAY_MS));
      return [itemId, -Number(_sum.quantity) / days];
    }),
  );
}

export async function listSuggestions(auth: AuthContext, warehouseId: number): Promise<PurchaseSuggestion[]> {
  await getWarehouse(auth, warehouseId);
  const [levels, usageByItem] = await Promise.all([loadStockLevels(warehouseId), getDailyUsage(warehouseId)]);
  const shortages = levels.flatMap(({ item, available, incoming, minQuantity, maxQuantity }) => {
    const dailyUsage = usageByItem.get(item.id) ?? 0;
    const projected = available + incoming;
    const reorderPoint = Math.max(minQuantity, dailyUsage * REORDER_DAYS);
    if (reorderPoint === 0 ? projected >= 0 : projected >= reorderPoint) return [];
    const target = Math.max(maxQuantity, minQuantity, dailyUsage * RESTOCK_COVER_DAYS);
    return {
      item,
      available,
      incoming,
      minQuantity,
      dailyUsage: roundQuantity(dailyUsage),
      daysLeft: dailyUsage > 0 ? Math.max(0, Math.floor(available / dailyUsage)) : null,
      suggestedQuantity: Math.ceil(target - projected),
    };
  });
  const items = await prisma.inventoryItem.findMany({
    where: { id: { in: shortages.map(({ item }) => item.id) } },
    include: { defaultSupplier: referenceSelect, supplierItems: { include: { supplier: referenceSelect } } },
  });
  const supplierByItem = new Map(
    items.map(({ id, defaultSupplier, supplierItems }) => {
      const [cheapest] = supplierItems.sort(
        (first, second) => first.price / Number(first.factor) - second.price / Number(second.factor),
      );
      return [id, defaultSupplier ?? cheapest?.supplier ?? null];
    }),
  );
  return shortages.map((shortage) => ({ ...shortage, supplier: supplierByItem.get(shortage.item.id) ?? null }));
}
