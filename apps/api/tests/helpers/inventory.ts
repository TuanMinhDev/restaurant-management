import type { StockLevel } from '@restaurant/shared';
import { prisma } from '../../src/config/database';
import type { Agent } from './client';

export const getWarehouseId = async (code: 'Q1' | 'KHO-TONG') =>
  (
    await prisma.warehouse.findFirstOrThrow({
      where: code === 'Q1' ? { branch: { code }, isSalesDefault: true } : { code },
    })
  ).id;

export const getItemId = async (code: string) => (await prisma.inventoryItem.findUniqueOrThrow({ where: { code } })).id;

export async function getStock(agent: Agent, warehouseId: number, itemId: number): Promise<StockLevel> {
  const { body } = await agent.get(`/api/inventory/stock?warehouseId=${warehouseId}&pageSize=100`).expect(200);
  return (body.items as StockLevel[]).find(({ item }) => item.id === itemId)!;
}

export async function assertLedgerMatches() {
  const [balances, sums, lots] = await Promise.all([
    prisma.stockBalance.findMany(),
    prisma.stockTransaction.groupBy({ by: ['warehouseId', 'itemId'], _sum: { quantity: true } }),
    prisma.stockLot.groupBy({ by: ['warehouseId', 'itemId'], _sum: { quantity: true } }),
  ]);
  const read = (rows: typeof sums | typeof lots, warehouseId: number, itemId: number) =>
    Number(rows.find((row) => row.warehouseId === warehouseId && row.itemId === itemId)?._sum.quantity ?? 0);
  return balances.filter(({ warehouseId, itemId, quantity }) => {
    const onHand = Number(quantity);
    return (
      Math.abs(read(sums, warehouseId, itemId) - onHand) > 0.0005 ||
      Math.abs(read(lots, warehouseId, itemId) - Math.max(onHand, 0)) > 0.0005
    );
  });
}
