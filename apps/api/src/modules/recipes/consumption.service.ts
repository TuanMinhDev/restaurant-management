import { PERMISSIONS } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { Order, OrderItem } from '../../generated/prisma/client';
import { type AppliedChange, applyStockChanges } from '../inventory/stock.engine';
import { findWarehouseUserIds } from '../inventory/warehouse.policy';
import { createNotifications } from '../notifications/notification.service';
import { calculateNeeds } from './recipe.calculator';

const distinct = (values: (string | null)[]) => [...new Set(values.filter((value) => value !== null))];

function describeImpact(products: string[], options: string[]) {
  if (products.length) return `Món bị ảnh hưởng: ${products.join(', ')}`;
  if (options.length) return `Lựa chọn bị ảnh hưởng: ${options.join(', ')}`;
  return 'Kho cửa hàng đã hết mặt hàng này';
}

async function notifyOutOfStock(db: DbClient, warehouseId: number, changes: AppliedChange[]) {
  const emptied = changes.filter(({ before, after }) => before > 0 && after <= 0).map(({ itemId }) => itemId);
  if (emptied.length === 0) return [];
  const items = await db.inventoryItem.findMany({
    where: { id: { in: emptied } },
    include: {
      recipeItems: {
        where: { recipe: { isCurrent: true, product: { status: 'ACTIVE' } } },
        select: { optionName: true, recipe: { select: { product: { select: { name: true } } } } },
      },
    },
  });
  const [keepers, kitchen] = await Promise.all([
    findWarehouseUserIds(db, warehouseId, PERMISSIONS.INVENTORY_VIEW),
    findWarehouseUserIds(db, warehouseId, PERMISSIONS.MENU_AVAILABILITY),
  ]);
  const userIds = [...new Set([...keepers, ...kitchen])];
  for (const { name, recipeItems } of items) {
    const products = distinct(recipeItems.map(({ optionName, recipe }) => (optionName ? null : recipe.product.name)));
    const options = distinct(recipeItems.map(({ optionName }) => optionName));
    await createNotifications(db, {
      userIds,
      title: `Hết ${name}`.slice(0, 120),
      body: describeImpact(products, options).slice(0, 255),
      link: '/dashboard/inventory?tab=stock',
    });
  }
  return userIds;
}

export async function consumeIngredients(tx: DbClient, order: Order, orderItems: OrderItem[], actorId: number) {
  const [recipes, warehouse, options] = await Promise.all([
    tx.recipe.findMany({
      where: { productId: { in: orderItems.map(({ productId }) => productId) }, isCurrent: true },
      include: { items: true },
    }),
    tx.warehouse.findFirst({ where: { branchId: order.branchId, isSalesDefault: true, isActive: true } }),
    tx.orderItemOption.findMany({ where: { orderItemId: { in: orderItems.map(({ id }) => id) } } }),
  ]);
  const costs = new Map<number, number>();
  if (!warehouse) return { costs, recipients: [] };
  const recipeByProduct = new Map(recipes.map((recipe) => [recipe.productId, recipe.items]));
  const changes = await applyStockChanges(
    tx,
    { warehouseId: warehouse.id, reference: order.code, actorId, allowNegative: true },
    orderItems.flatMap(({ id, productId, productName, quantity, remakeCount }) => {
      const optionNames = options.filter(({ orderItemId }) => orderItemId === id).map(({ optionName }) => optionName);
      const needs = calculateNeeds(recipeByProduct.get(productId) ?? [], optionNames, quantity);
      return [...needs].map(([itemId, needed]) => ({
        itemId,
        orderItemId: id,
        quantity: -needed,
        movement: remakeCount > 0 ? ('REMAKE' as const) : ('SALE' as const),
        note: productName,
      }));
    }),
  );
  for (const { orderItemId, value } of changes) {
    if (orderItemId) costs.set(orderItemId, (costs.get(orderItemId) ?? 0) - value);
  }
  return { costs, recipients: await notifyOutOfStock(tx, warehouse.id, changes) };
}

export async function getReservedQuantities(warehouseId: number) {
  const reserved = new Map<number, number>();
  const warehouse = await prisma.warehouse.findUnique({ where: { id: warehouseId } });
  if (!warehouse?.isSalesDefault || !warehouse.branchId) return reserved;
  const waiting = await prisma.orderItem.findMany({
    where: {
      kitchenStatus: 'QUEUED',
      order: { branchId: warehouse.branchId, status: { in: ['CONFIRMED', 'PREPARING'] } },
    },
    include: { options: { select: { optionName: true } } },
  });
  const recipes = await prisma.recipe.findMany({
    where: { isCurrent: true, productId: { in: waiting.map(({ productId }) => productId) } },
    include: { items: true },
  });
  const recipeByProduct = new Map(recipes.map((recipe) => [recipe.productId, recipe.items]));
  for (const { productId, quantity, options } of waiting) {
    const needs = calculateNeeds(
      recipeByProduct.get(productId) ?? [],
      options.map(({ optionName }) => optionName),
      quantity,
    );
    needs.forEach((needed, itemId) => reserved.set(itemId, (reserved.get(itemId) ?? 0) + needed));
  }
  return reserved;
}
