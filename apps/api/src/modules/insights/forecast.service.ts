import {
  type DemandForecast,
  FORECAST_DAYS,
  FORECAST_WEEKS,
  type IngredientForecast,
  addDays,
  calculateNeeds,
  getStoreDate,
  roundQuantity,
} from '@restaurant/shared';
import { prisma } from '../../config/database';
import { Prisma } from '../../generated/prisma/client';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { optionGroupInclude } from '../menu/menu.mapper';
import { getDefaultOptionNames } from '../recipes/recipe.calculator';
import { type NumericRow, createScope, soldCondition, storeDay } from '../reports/report.scope';
import { type DailyQuantities, forecastQuantity, measureAccuracy } from './forecast.calculator';

const WHOLE_UNIT_FROM = 10;

const DAYS_PER_WEEK = 7;
const HISTORY_DAYS = (FORECAST_WEEKS + 1) * DAYS_PER_WEEK;

const nextDates = (from: string) => Array.from({ length: FORECAST_DAYS }, (_, index) => addDays(from, index));

async function findDailySales(branchId: number, today: string) {
  const scope = createScope({ in: [branchId] }, addDays(today, -HISTORY_DAYS), addDays(today, -1));
  const rows = await prisma.$queryRaw<({ productId: number; day: string } & NumericRow<'quantity'>)[]>`
    SELECT i.product_id AS productId, ${storeDay(Prisma.sql`o.completed_at`)} AS day, SUM(i.quantity) AS quantity
    FROM order_items i JOIN orders o ON o.id = i.order_id
    WHERE ${soldCondition(scope)} GROUP BY i.product_id, day`;
  const history = new Map<number, DailyQuantities>();
  for (const { productId, day, quantity } of rows) {
    const daily = history.get(productId) ?? new Map<string, number>();
    daily.set(day, Number(quantity));
    history.set(productId, daily);
  }
  const days = rows.map(({ day }) => day).sort();
  return { history, firstDate: days[0] ?? null };
}

function getAccuracy(history: Map<number, DailyQuantities>, firstDate: string | null, today: string) {
  const start = addDays(today, -DAYS_PER_WEEK);
  if (!firstDate || firstDate > addDays(start, -DAYS_PER_WEEK)) return null;
  const pairs = nextDates(start).flatMap((date) =>
    [...history.values()].map((daily) => ({
      expected: forecastQuantity(daily, date, firstDate, addDays(start, -1)),
      actual: daily.get(date) ?? 0,
    })),
  );
  return measureAccuracy(pairs);
}

async function forecastIngredients(
  branchId: number,
  dates: string[],
  products: { productId: number; quantities: number[] }[],
): Promise<IngredientForecast[]> {
  const [recipes, warehouse] = await Promise.all([
    prisma.recipe.findMany({
      where: { isCurrent: true, productId: { in: products.map(({ productId }) => productId) } },
      include: { items: true, product: { include: optionGroupInclude } },
    }),
    prisma.warehouse.findFirst({ where: { branchId, isSalesDefault: true, isActive: true } }),
  ]);
  if (!warehouse) return [];
  const recipeByProduct = new Map(recipes.map((recipe) => [recipe.productId, recipe]));
  const dailyNeeds = dates.map((_, day) => {
    const total = new Map<number, number>();
    for (const { productId, quantities } of products) {
      const recipe = recipeByProduct.get(productId);
      if (!recipe) continue;
      const optionNames = getDefaultOptionNames(recipe.product.optionGroups);
      const needs = calculateNeeds(recipe.items, optionNames, quantities[day] ?? 0);
      needs.forEach((quantity, itemId) => total.set(itemId, (total.get(itemId) ?? 0) + quantity));
    }
    return total;
  });
  const itemIds = [...new Set(dailyNeeds.flatMap((needs) => [...needs.keys()]))];
  const balances = await prisma.stockBalance.findMany({
    where: { warehouseId: warehouse.id, itemId: { in: itemIds } },
    include: { item: { select: { name: true, unit: true } } },
  });
  return balances
    .map(({ itemId, item, quantity }) => {
      const onHand = Number(quantity);
      let needed = 0;
      let runsOutOn: string | null = null;
      dailyNeeds.forEach((needs, day) => {
        needed += needs.get(itemId) ?? 0;
        if (!runsOutOn && needed > onHand) runsOutOn = dates[day] ?? null;
      });
      return {
        itemId,
        itemName: item.name,
        unit: item.unit,
        needed: roundUpQuantity(needed),
        onHand,
        shortage: roundUpQuantity(Math.max(needed - onHand, 0)),
        runsOutOn,
      };
    })
    .sort(
      (left, right) =>
        (left.runsOutOn ?? '9999').localeCompare(right.runsOutOn ?? '9999') || right.needed - left.needed,
    );
}

const roundUpQuantity = (value: number) => (value >= WHOLE_UNIT_FROM ? Math.ceil(value) : roundQuantity(value));

export async function getDemandForecast(auth: AuthContext, branchId: number): Promise<DemandForecast> {
  assertBranchAccess(auth, branchId);
  const today = getStoreDate();
  const dates = nextDates(today);
  const { history, firstDate } = await findDailySales(branchId, today);
  const records = await prisma.product.findMany({
    where: { id: { in: [...history.keys()] }, status: 'ACTIVE' },
    select: { id: true, name: true },
  });
  const products = records
    .map(({ id, name }) => {
      const quantities = dates.map((date) =>
        Math.round(forecastQuantity(history.get(id)!, date, firstDate, addDays(today, -1))),
      );
      return {
        productId: id,
        productName: name,
        quantities,
        total: quantities.reduce((sum, quantity) => sum + quantity, 0),
      };
    })
    .filter(({ total }) => total > 0)
    .sort((left, right) => right.total - left.total);
  const daysOfData = firstDate ? (Date.parse(today) - Date.parse(firstDate)) / 86_400_000 : 0;
  return {
    dates,
    weeksOfData: Math.min(FORECAST_WEEKS, Math.floor(daysOfData / DAYS_PER_WEEK)),
    accuracy: getAccuracy(history, firstDate, today),
    products,
    ingredients: await forecastIngredients(branchId, dates, products),
  };
}
