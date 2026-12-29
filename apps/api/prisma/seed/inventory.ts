import { ROLES, addDays, getStoreDate } from '@restaurant/shared';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { hashPassword } from '../../src/lib/password';
import { applyStockChanges } from '../../src/modules/inventory/stock.engine';
import { createSalesWarehouse } from '../../src/modules/inventory/warehouse.service';
import { drinkIngredients } from './drink-ingredients';
import { toppingAndPackaging } from './topping-and-packaging';
import { recipes } from './recipe-data';
import { suppliers } from './supplier-data';

const items = [...drinkIngredients, ...toppingAndPackaging];

const BRANCH_CODE = 'Q1';
const STOREKEEPER = { phone: '0900000007', fullName: 'Kho Quận 1' };
const MAX_STOCK_RATIO = 4;

async function seedCatalog(db: PrismaClient) {
  await db.supplier.createMany({ data: suppliers, skipDuplicates: true });
  await db.inventoryCategory.createMany({
    data: [...new Set(items.map(({ category }) => category))].map((name) => ({ name })),
    skipDuplicates: true,
  });
  for (const { category, supplier, packs, packPrice, shelfDays, code, name, unit, kind } of items) {
    const [packName, factor] = packs[0]!;
    await db.inventoryItem.create({
      data: {
        code,
        name,
        unit,
        kind,
        tracksExpiry: shelfDays !== undefined,
        referenceCost: packPrice / factor,
        category: { connect: { name: category } },
        defaultSupplier: { connect: { code: supplier } },
        units: { create: packs.map(([unitName, unitFactor]) => ({ name: unitName, factor: unitFactor })) },
        supplierItems: {
          create: { unitName: packName, factor, price: packPrice, supplier: { connect: { code: supplier } } },
        },
      },
    });
  }
}

async function seedWarehouses(db: PrismaClient) {
  const branches = await db.branch.findMany({ include: { warehouses: true } });
  for (const branch of branches) {
    if (branch.warehouses.length === 0) await createSalesWarehouse(db, branch);
  }
  await db.warehouse.create({ data: { code: 'KHO-TONG', name: 'Kho tổng' } });
  const warehouses = await db.warehouse.findMany({ select: { id: true } });
  const created = await db.inventoryItem.findMany({ select: { id: true } });
  await db.stockBalance.createMany({
    data: warehouses.flatMap(({ id }) => created.map((item) => ({ warehouseId: id, itemId: item.id }))),
    skipDuplicates: true,
  });
}

async function seedStock(db: PrismaClient, branchId: number, actorId: number) {
  const warehouse = await db.warehouse.findFirstOrThrow({ where: { branchId, isSalesDefault: true } });
  const records = await db.inventoryItem.findMany({ select: { id: true, code: true } });
  const idByCode = new Map(records.map(({ id, code }) => [code, id]));
  const today = getStoreDate();
  for (const { code, packs, minPacks } of items) {
    const minQuantity = minPacks * packs[0]![1];
    await db.stockBalance.update({
      where: { warehouseId_itemId: { warehouseId: warehouse.id, itemId: idByCode.get(code)! } },
      data: { minQuantity, maxQuantity: minQuantity * MAX_STOCK_RATIO },
    });
  }
  await db.$transaction((tx) =>
    applyStockChanges(
      tx,
      { warehouseId: warehouse.id, reference: 'TON-DAU', actorId },
      items.map(({ code, packs, packPrice, openingPacks, shelfDays }) => {
        const quantity = openingPacks * packs[0]![1];
        const expiresOn = shelfDays === undefined ? null : addDays(today, shelfDays);
        return {
          itemId: idByCode.get(code)!,
          quantity,
          movement: 'RECEIPT' as const,
          unitCost: packPrice / packs[0]![1],
          lots: [{ code: null, expiresOn, quantity }],
          note: 'Tồn đầu kỳ',
        };
      }),
    ),
  );
  return idByCode;
}

async function seedRecipes(db: PrismaClient, idByCode: Map<string, number>, createdById: number) {
  for (const [name, lines] of Object.entries(recipes)) {
    const product = await db.product.findFirst({ where: { name } });
    if (!product) continue;
    await db.recipe.create({
      data: {
        productId: product.id,
        version: 1,
        createdById,
        items: {
          create: lines.map(([code, quantity, wastePercent = 0, optionName = null]) => ({
            itemId: idByCode.get(code)!,
            quantity,
            wastePercent,
            optionName,
          })),
        },
      },
    });
  }
}

export async function seedInventory(db: PrismaClient, password: string) {
  const [branch, admin] = await Promise.all([
    db.branch.findUnique({ where: { code: BRANCH_CODE } }),
    db.user.findFirst({ where: { roles: { some: { role: { code: ROLES.ADMIN } } } } }),
  ]);
  if (!branch || !admin || (await db.inventoryItem.count())) return false;
  if (!(await db.user.findUnique({ where: { phone: STOREKEEPER.phone } }))) {
    await db.user.create({
      data: {
        ...STOREKEEPER,
        passwordHash: await hashPassword(password),
        roles: { create: { role: { connect: { code: ROLES.STOREKEEPER } } } },
        branches: { create: { branchId: branch.id } },
      },
    });
  }
  await seedCatalog(db);
  await seedWarehouses(db);
  await seedRecipes(db, await seedStock(db, branch.id, admin.id), admin.id);
  return true;
}
