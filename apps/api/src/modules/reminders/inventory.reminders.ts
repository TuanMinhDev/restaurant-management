import { OPEN_PURCHASE_ORDER_STATUSES, PERMISSIONS, getBusinessDate, getStoreDate } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { loadStockLevels } from '../inventory/stock.service';
import { findWarehouseUserIds } from '../inventory/warehouse.policy';
import type { Reminder } from './reminder.types';

const NAME_LIMIT = 4;

const summarize = (names: string[]) => {
  const shown = names.slice(0, NAME_LIMIT).join(', ');
  return names.length > NAME_LIMIT ? `${shown} và ${names.length - NAME_LIMIT} mặt hàng khác` : shown;
};

export async function findStockReminders(now: Date): Promise<Reminder[]> {
  const date = getBusinessDate(now);
  const warehouses = await prisma.warehouse.findMany({ where: { isActive: true } });
  const sent = await prisma.reminderLog.findMany({ where: { key: { startsWith: `stock:${date}:` } } });
  const sentKeys = new Set(sent.map(({ key }) => key));
  const reminders: Reminder[] = [];
  for (const { id, name } of warehouses) {
    const keys = { low: `stock:${date}:low:${id}`, expiry: `stock:${date}:expiry:${id}` };
    if (sentKeys.has(keys.low) && sentKeys.has(keys.expiry)) continue;
    const levels = await loadStockLevels(id);
    const low = levels.filter(({ alerts }) => alerts.some((alert) => ['NEGATIVE', 'OUT', 'LOW'].includes(alert)));
    const expiring = levels.filter(({ alerts }) => alerts.some((alert) => ['EXPIRED', 'EXPIRING'].includes(alert)));
    const userIds = await findWarehouseUserIds(prisma, id, PERMISSIONS.INVENTORY_VIEW);
    if (low.length) {
      reminders.push({
        key: keys.low,
        userIds,
        title: `${name}: ${low.length} mặt hàng dưới định mức`,
        body: summarize(low.map(({ item }) => item.name)),
        link: '/dashboard/purchasing?tab=suggestions',
      });
    }
    if (expiring.length) {
      reminders.push({
        key: keys.expiry,
        userIds,
        title: `${name}: hàng sắp hoặc đã hết hạn`,
        body: summarize(expiring.map(({ item }) => item.name)),
        link: '/dashboard/inventory?tab=stock',
      });
    }
  }
  return reminders;
}

export async function findLateOrderReminders(now: Date): Promise<Reminder[]> {
  const orders = await prisma.purchaseOrder.findMany({
    where: { status: { in: OPEN_PURCHASE_ORDER_STATUSES }, expectedOn: { lt: getStoreDate(now) } },
    include: { supplier: { select: { name: true } } },
  });
  return Promise.all(
    orders.map(async ({ id, code, expectedOn, warehouseId, supplier }) => ({
      key: `purchase-late:${id}:${expectedOn}`,
      userIds: await findWarehouseUserIds(prisma, warehouseId, PERMISSIONS.PURCHASE_MANAGE),
      title: 'Đơn đặt hàng giao trễ',
      body: `${code} của ${supplier.name}, hẹn ngày ${expectedOn}`,
      link: '/dashboard/purchasing?tab=orders',
    })),
  );
}
