import {
  type RecipeDetail,
  type RecipeLine,
  type RecipeSummary,
  type RecipeSupply,
  getGrossQuantity,
  type productQuerySchema,
  type recipeSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { itemReferenceSelect, toItemReference } from '../inventory/inventory.mapper';
import { getActiveItems } from '../inventory/item.service';
import { getWarehouse } from '../inventory/warehouse.policy';
import { optionGroupInclude, toOptionGroup } from '../menu/menu.mapper';
import { getDefaultOptionNames } from './recipe.calculator';

const recipeInclude = {
  createdBy: { select: { fullName: true } },
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.RecipeInclude;

type RecipeRecord = Prisma.RecipeGetPayload<{ include: typeof recipeInclude }>;

async function getItemCosts(db: DbClient = prisma) {
  const items = await db.inventoryItem.findMany({
    include: { balances: { where: { quantity: { gt: 0 } }, select: { quantity: true, averageCost: true } } },
  });
  return new Map(
    items.map(({ id, referenceCost, balances }) => {
      const quantity = balances.reduce((sum, balance) => sum + Number(balance.quantity), 0);
      const value = balances.reduce((sum, balance) => sum + Number(balance.quantity) * Number(balance.averageCost), 0);
      return [id, quantity > 0 ? value / quantity : Number(referenceCost)];
    }),
  );
}

const toLine = (costs: Map<number, number>, line: RecipeRecord['items'][number]): RecipeLine => ({
  item: line.item,
  optionName: line.optionName,
  quantity: Number(line.quantity),
  wastePercent: Number(line.wastePercent),
  cost: Math.round(getGrossQuantity(Number(line.quantity), Number(line.wastePercent)) * (costs.get(line.itemId) ?? 0)),
});

const getBaseCost = (costs: Map<number, number>, recipe: RecipeRecord, defaultOptions: string[]) =>
  recipe.items
    .filter(({ optionName }) => !optionName || defaultOptions.includes(optionName))
    .reduce((sum, line) => sum + toLine(costs, line).cost, 0);

const productInclude = {
  ...optionGroupInclude,
  category: { select: { name: true } },
  recipes: { where: { isCurrent: true }, include: recipeInclude },
} satisfies Prisma.ProductInclude;

const toSummary = (
  costs: Map<number, number>,
  product: Prisma.ProductGetPayload<{ include: typeof productInclude }>,
): RecipeSummary => {
  const recipe = product.recipes.find(({ isCurrent }) => isCurrent);
  const cost = recipe ? getBaseCost(costs, recipe, getDefaultOptionNames(product.optionGroups)) : null;
  return {
    productId: product.id,
    productName: product.name,
    imageUrl: product.imageUrl,
    categoryName: product.category.name,
    price: product.basePrice,
    version: recipe?.version ?? null,
    cost,
    marginPercent: cost === null || product.basePrice === 0 ? null : (1 - cost / product.basePrice) * 100,
  };
};

export async function listRecipes(query: z.output<typeof productQuerySchema>) {
  const where = { categoryId: query.categoryId, ...(query.search && { name: { contains: query.search } }) };
  const [products, total, costs] = await Promise.all([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { id: 'asc' }],
      ...toPageArgs(query),
    }),
    prisma.product.count({ where }),
    getItemCosts(),
  ]);
  return toPaginated(
    products.map((product) => toSummary(costs, product)),
    total,
    query,
  );
}

export async function getRecipe(productId: number): Promise<RecipeDetail> {
  const [product, costs] = await Promise.all([
    prisma.product.findUnique({
      where: { id: productId },
      include: {
        ...productInclude,
        recipes: { include: recipeInclude, orderBy: { version: 'desc' } },
      },
    }),
    getItemCosts(),
  ]);
  if (!product) throw notFound('Không tìm thấy món');
  return {
    ...toSummary(costs, product),
    optionNames: [...new Set(product.optionGroups.flatMap(({ options }) => options.map(({ name }) => name)))],
    optionGroups: product.optionGroups.map((group) => toOptionGroup(group)),
    versions: product.recipes.map((recipe) => ({
      version: recipe.version,
      isCurrent: recipe.isCurrent,
      note: recipe.note,
      createdBy: recipe.createdBy.fullName,
      createdAt: recipe.createdAt.toISOString(),
      items: recipe.items.map((line) => toLine(costs, line)),
    })),
  };
}

export async function listSupplies(auth: AuthContext, productId: number, warehouseId: number): Promise<RecipeSupply[]> {
  await getWarehouse(auth, warehouseId);
  const [items, costs] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { recipeItems: { some: { recipe: { productId, isCurrent: true } } } },
      include: { units: { orderBy: { factor: 'asc' } }, balances: { where: { warehouseId } } },
    }),
    getItemCosts(),
  ]);
  return items.map((item) => ({
    item: toItemReference(item),
    units: item.units.map(({ name, factor }) => ({ name, factor: Number(factor) })),
    unitCost: costs.get(item.id) ?? 0,
    quantity: Number(item.balances[0]?.quantity ?? 0),
  }));
}

export async function saveRecipe(auth: AuthContext, productId: number, input: z.output<typeof recipeSchema>) {
  const { optionNames } = await getRecipe(productId);
  input.items.forEach(({ optionName }, index) => {
    if (optionName && !optionNames.includes(optionName)) {
      throw invalidField(`items.${index}.optionName`, 'Món không có lựa chọn này');
    }
  });
  await getActiveItems(
    prisma,
    input.items.map(({ itemId }) => itemId),
  );
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`;
    const latest = await tx.recipe.findFirst({ where: { productId }, orderBy: { version: 'desc' } });
    await tx.recipe.updateMany({ where: { productId, isCurrent: true }, data: { isCurrent: false } });
    const version = (latest?.version ?? 0) + 1;
    await tx.recipe.create({
      data: { productId, version, note: input.note, createdById: auth.userId, items: { create: input.items } },
    });
    await recordAudit(tx, auth, {
      action: 'recipe.update',
      entity: 'recipe',
      entityId: productId,
      after: { version, ...input },
    });
  });
  return getRecipe(productId);
}
