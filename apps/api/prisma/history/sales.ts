import { randomUUID } from 'node:crypto';
import { addDays, calculateLineTotal, getDeliveryFee, getStoreDate, startOfStoreDay } from '@restaurant/shared';
import type { Branch, Prisma, PrismaClient } from '../../src/generated/prisma/client';
import { optionGroupInclude } from '../../src/modules/menu/menu.mapper';
import { calculateNeeds } from '../../src/modules/recipes/recipe.calculator';
import type { Random } from './random';

const MINUTE_MS = 60_000;
const WEEKDAY_ORDERS = [52, 34, 35, 36, 38, 46, 56];
const HOUR_WEIGHTS: Record<number, number> = {
  7: 6,
  8: 8,
  9: 6,
  10: 4,
  11: 4,
  12: 6,
  13: 6,
  14: 8,
  15: 10,
  16: 8,
  17: 5,
  18: 5,
  19: 8,
  20: 9,
  21: 6,
};
const TYPES = ['COUNTER', 'DINE_IN', 'PICKUP', 'DELIVERY'] as const;
const TYPE_WEIGHTS = [6, 1, 1, 4];
const GUEST_NAMES = ['Khách lẻ', 'Anh Nam', 'Chị Hoa', 'Anh Dũng', 'Chị Linh', 'Cô Thảo'];
const LARGE_RATE = 0.3;
const TOPPING_RATE = 0.35;
const POPULARITY = [12, 6, 5, 9, 11, 5, 7, 4, 10, 6, 5, 6, 3, 5, 4, 4, 2, 4, 2, 3, 3];

interface Staff {
  cashiers: number[];
  baristaId: number;
}

type Usage = Map<number, number>;

async function loadMenu(db: PrismaClient) {
  const products = await db.product.findMany({
    where: { status: 'ACTIVE' },
    include: { ...optionGroupInclude, recipes: { where: { isCurrent: true }, include: { items: true } } },
    orderBy: { id: 'asc' },
  });
  const costs = new Map(
    (await db.inventoryItem.findMany()).map(({ id, referenceCost }) => [id, Number(referenceCost)]),
  );
  return {
    costs,
    products: products.map(({ id, name, basePrice, recipes, optionGroups }) => ({
      id,
      name,
      price: basePrice,
      recipe: recipes[0]?.items ?? [],
      optionGroups,
    })),
  };
}

type Menu = Awaited<ReturnType<typeof loadMenu>>;

function pickOptions(random: Random, groups: Menu['products'][number]['optionGroups']) {
  return groups.flatMap(({ name: groupName, minSelect, options }) => {
    const isOptional = minSelect === 0;
    if (isOptional && random.next() >= TOPPING_RATE) return [];
    const isDefault = !isOptional && random.next() >= LARGE_RATE;
    const option = options[isDefault ? 0 : random.between(isOptional ? 0 : 1, options.length - 1)]!;
    return [{ groupName, optionName: option.name, extraPrice: option.extraPrice }];
  });
}

function buildItems(random: Random, { products, costs }: Menu, baristaId: number, startedAt: Date) {
  const lines = random.between(1, 3);
  return Array.from({ length: lines }, () => {
    const { id, name, price, recipe, optionGroups } =
      products[random.pickIndex(products.map((_, position) => POPULARITY[position] ?? 1))]!;
    const quantity = random.between(1, 2);
    const options = pickOptions(random, optionGroups);
    const needs = calculateNeeds(
      recipe,
      options.map(({ optionName }) => optionName),
      quantity,
    );
    const cost = [...needs].reduce((sum, [itemId, needed]) => sum + needed * (costs.get(itemId) ?? 0), 0);
    return {
      needs,
      data: {
        productId: id,
        productName: name,
        unitPrice: price,
        quantity,
        lineTotal: calculateLineTotal(
          price,
          options.map(({ extraPrice }) => extraPrice),
          quantity,
        ),
        ingredientCost: Math.round(cost),
        kitchenStatus: 'DONE' as const,
        preparedById: baristaId,
        startedAt,
        finishedAt: new Date(startedAt.getTime() + random.between(2, 6) * MINUTE_MS),
        options: { create: options },
      },
    };
  });
}

async function createOrder(
  db: PrismaClient,
  random: Random,
  { branch, menu, staff, date, index }: { branch: Branch; menu: Menu; staff: Staff; date: string; index: number },
) {
  const hours = Object.keys(HOUR_WEIGHTS).map(Number);
  const hour = hours[random.pickIndex(Object.values(HOUR_WEIGHTS))]!;
  const createdAt = new Date(startOfStoreDay(date).getTime() + (hour * 60 + random.between(0, 59)) * MINUTE_MS);
  const startedAt = new Date(createdAt.getTime() + random.between(1, 3) * MINUTE_MS);
  const completedAt = new Date(createdAt.getTime() + random.between(8, 30) * MINUTE_MS);
  const type = TYPES[random.pickIndex(TYPE_WEIGHTS)]!;
  const items = buildItems(random, menu, staff.baristaId, startedAt);
  const subtotal = items.reduce((sum, { data }) => sum + data.lineTotal, 0);
  const deliveryFee = type === 'DELIVERY' ? getDeliveryFee(branch, subtotal) : 0;
  const total = subtotal + deliveryFee;
  const method = random.next() < 0.55 ? ('CASH' as const) : ('BANK_TRANSFER' as const);
  const actorId = staff.cashiers[random.between(0, staff.cashiers.length - 1)]!;
  const isCancelled = random.next() < 0.04;
  const order: Prisma.OrderUncheckedCreateInput = {
    code: `LS${date.slice(2).replaceAll('-', '')}${String(index).padStart(3, '0')}`,
    clientRequestId: randomUUID(),
    branchId: branch.id,
    createdById: actorId,
    type,
    queueNumber: index,
    isTakeaway: type !== 'DINE_IN' && (type !== 'COUNTER' || random.next() < 0.7),
    paymentMethod: method,
    customerName: GUEST_NAMES[random.between(0, GUEST_NAMES.length - 1)]!,
    deliveryPartner: type === 'DELIVERY' ? (index % 2 ? 'GRAB' : 'XANH_SM') : null,
    deliveryAddress: type === 'DELIVERY' ? 'Quận 1, TP. Hồ Chí Minh' : null,
    subtotal,
    deliveryFee,
    total,
    confirmedAt: createdAt,
    createdAt,
    items: { create: items.map(({ data }) => (isCancelled ? { ...data, ingredientCost: 0 } : data)) },
    ...(isCancelled
      ? {
          status: 'CANCELLED',
          cancelReason: 'Khách đổi ý',
          statusLogs: { create: { toStatus: 'CANCELLED', changedById: actorId, createdAt: startedAt } },
        }
      : {
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          completedAt,
          statusLogs: { create: { toStatus: 'COMPLETED', changedById: actorId, createdAt: completedAt } },
          payments: { create: { kind: 'CHARGE', method, amount: total, createdById: actorId, createdAt: completedAt } },
        }),
  };
  await db.order.create({ data: order });
  return isCancelled ? [] : items;
}

async function recordUsage(
  db: PrismaClient,
  { warehouseId, actorId, date, usage }: { warehouseId: number; actorId: number; date: string; usage: Usage },
) {
  const balances = await db.stockBalance.findMany({ where: { warehouseId, itemId: { in: [...usage.keys()] } } });
  const items = await db.inventoryItem.findMany({ where: { id: { in: [...usage.keys()] } } });
  const costById = new Map(items.map(({ id, referenceCost }) => [id, Number(referenceCost)]));
  const reference = `LICH-SU-${date}`;
  await db.stockTransaction.createMany({
    data: balances.flatMap(({ itemId, quantity }) => {
      const used = Math.round((usage.get(itemId) ?? 0) * 1000) / 1000;
      const unitCost = costById.get(itemId) ?? 0;
      const value = Math.round(used * unitCost);
      const common = { warehouseId, itemId, unitCost, reference, actorId };
      return [
        {
          ...common,
          movement: 'RECEIPT' as const,
          quantity: used,
          value,
          balanceAfter: Number(quantity) + used,
          createdAt: new Date(startOfStoreDay(date).getTime() + 5 * 60 * MINUTE_MS),
        },
        {
          ...common,
          movement: 'SALE' as const,
          quantity: -used,
          value: -value,
          balanceAfter: Number(quantity),
          createdAt: new Date(startOfStoreDay(date).getTime() + 22 * 60 * MINUTE_MS),
        },
      ];
    }),
  });
}

export async function createSalesHistory(
  db: PrismaClient,
  random: Random,
  { branch, staff, days }: { branch: Branch; staff: Staff; days: number },
) {
  const menu = await loadMenu(db);
  const warehouse = await db.warehouse.findFirstOrThrow({ where: { branchId: branch.id, isSalesDefault: true } });
  const today = getStoreDate();
  let count = 0;
  for (let offset = days; offset >= 1; offset -= 1) {
    const date = addDays(today, -offset);
    const orders = WEEKDAY_ORDERS[new Date(date).getUTCDay()]! + random.between(-3, 3);
    const usage: Usage = new Map();
    for (let index = 1; index <= orders; index += 1) {
      const items = await createOrder(db, random, { branch, menu, staff, date, index });
      for (const { needs } of items) {
        needs.forEach((needed, itemId) => usage.set(itemId, (usage.get(itemId) ?? 0) + needed));
      }
    }
    await recordUsage(db, { warehouseId: warehouse.id, actorId: staff.cashiers[0]!, date, usage });
    count += orders;
  }
  return count;
}
