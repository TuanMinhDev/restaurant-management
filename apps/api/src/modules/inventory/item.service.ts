import type { inventoryCategorySchema, inventoryItemQuerySchema, inventoryItemSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { inventoryItemInclude, toInventoryItem } from './inventory.mapper';

type ItemInput = z.output<typeof inventoryItemSchema>;

export const listInventoryCategories = () =>
  prisma.inventoryCategory.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } });

export async function saveInventoryCategory(
  auth: AuthContext,
  { name }: z.output<typeof inventoryCategorySchema>,
  id?: number,
) {
  try {
    const category = id
      ? await prisma.inventoryCategory.update({ where: { id }, data: { name } })
      : await prisma.inventoryCategory.create({ data: { name } });
    await recordAudit(prisma, auth, {
      action: id ? 'inventory_category.update' : 'inventory_category.create',
      entity: 'inventory_category',
      entityId: category.id,
      after: { name },
    });
    return category;
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('name', 'Nhóm hàng đã tồn tại');
    throw error;
  }
}

export async function listInventoryItems(query: z.output<typeof inventoryItemQuerySchema>) {
  const where: Prisma.InventoryItemWhereInput = {
    categoryId: query.categoryId,
    kind: query.kind,
    isActive: query.isActive,
    ...(query.search && { OR: [{ name: { contains: query.search } }, { code: { contains: query.search } }] }),
  };
  const [items, total] = await Promise.all([
    prisma.inventoryItem.findMany({
      where,
      include: inventoryItemInclude,
      orderBy: { name: 'asc' },
      ...toPageArgs(query),
    }),
    prisma.inventoryItem.count({ where }),
  ]);
  return toPaginated(items.map(toInventoryItem), total, query);
}

export async function listItemOptions() {
  const items = await prisma.inventoryItem.findMany({
    where: { isActive: true },
    include: inventoryItemInclude,
    orderBy: { name: 'asc' },
  });
  return items.map(toInventoryItem);
}

async function assertUnitUnchanged(db: DbClient, id: number, before: string, after: string) {
  if (before === after) return;
  const usages = await Promise.all([
    db.stockTransaction.count({ where: { itemId: id } }),
    db.recipeItem.count({ where: { itemId: id } }),
  ]);
  if (usages.some(Boolean)) {
    throw invalidField('unit', 'Mặt hàng đã phát sinh, không đổi được đơn vị gốc. Hãy thêm đơn vị quy đổi');
  }
}

export async function saveInventoryItem(auth: AuthContext, input: ItemInput, id?: number) {
  const { units, ...data } = input;
  try {
    return await prisma.$transaction(async (tx) => {
      const before = id ? await tx.inventoryItem.findUnique({ where: { id }, include: inventoryItemInclude }) : null;
      if (id && !before) throw notFound('Không tìm thấy mặt hàng');
      if (before) {
        await assertUnitUnchanged(tx, before.id, before.unit, data.unit);
        await tx.inventoryItemUnit.deleteMany({ where: { itemId: before.id } });
      }
      const unitData = { units: { create: units } };
      const item = before
        ? await tx.inventoryItem.update({
            where: { id: before.id },
            data: { ...data, ...unitData },
            include: inventoryItemInclude,
          })
        : await tx.inventoryItem.create({ data: { ...data, ...unitData }, include: inventoryItemInclude });
      if (!before) {
        const warehouses = await tx.warehouse.findMany({ select: { id: true } });
        await tx.stockBalance.createMany({
          data: warehouses.map((warehouse) => ({ warehouseId: warehouse.id, itemId: item.id })),
        });
      }
      const after = toInventoryItem(item);
      await recordAudit(tx, auth, {
        action: before ? 'inventory_item.update' : 'inventory_item.create',
        entity: 'inventory_item',
        entityId: item.id,
        before: before ? toInventoryItem(before) : undefined,
        after,
      });
      return after;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('code', 'Mã hàng đã tồn tại');
    throw error;
  }
}

export async function getItemUnits(db: DbClient, lines: { itemId: number; unitName: string }[]) {
  const items = await getActiveItems(
    db,
    lines.map(({ itemId }) => itemId),
  );
  return lines.map(({ itemId, unitName }) => {
    const item = items.get(itemId)!;
    if (unitName === item.unit) return 1;
    const unit = item.units.find(({ name }) => name === unitName);
    if (!unit) throw conflict(`${item.name} không có đơn vị "${unitName}"`);
    return Number(unit.factor);
  });
}

export async function getActiveItems(db: DbClient, ids: number[]) {
  const items = await db.inventoryItem.findMany({
    where: { id: { in: ids }, isActive: true },
    include: { units: true },
  });
  if (items.length !== new Set(ids).size) throw conflict('Có mặt hàng không tồn tại hoặc đã ngừng dùng');
  return new Map(items.map((item) => [item.id, item]));
}
