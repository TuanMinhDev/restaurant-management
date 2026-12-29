import type { MenuClass, MenuInsight, overviewQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { type NumericRow, createScope, soldCondition } from '../reports/report.scope';

const POPULARITY_RATIO = 0.7;

function getClass(isPopular: boolean, isProfitable: boolean): MenuClass {
  if (isPopular) return isProfitable ? 'STAR' : 'PLOWHORSE';
  return isProfitable ? 'PUZZLE' : 'DOG';
}

export async function getMenuInsight(
  auth: AuthContext,
  { branchId, from, to }: z.output<typeof overviewQuerySchema>,
): Promise<MenuInsight> {
  const scope = createScope(getBranchFilter(auth, branchId), from, to);
  const rows = await prisma.$queryRaw<
    ({ productId: number; name: string } & NumericRow<'quantity' | 'revenue' | 'cost'>)[]
  >`
    SELECT i.product_id AS productId, MAX(i.product_name) AS name, SUM(i.quantity) AS quantity,
      SUM(i.line_total) AS revenue, SUM(i.ingredient_cost) AS cost
    FROM order_items i JOIN orders o ON o.id = i.order_id
    WHERE ${soldCondition(scope)} GROUP BY i.product_id ORDER BY quantity DESC`;
  const sales = rows.map((row) => ({
    productId: row.productId,
    productName: row.name,
    quantity: Number(row.quantity),
    revenue: Number(row.revenue),
    cost: Number(row.cost),
  }));
  const quantity = sales.reduce((sum, row) => sum + row.quantity, 0);
  const margin = sales.reduce((sum, row) => sum + row.revenue - row.cost, 0);
  const popularityThreshold = sales.length ? (quantity / sales.length) * POPULARITY_RATIO : 0;
  const marginThreshold = quantity ? margin / quantity : 0;
  return {
    popularityThreshold: Math.round(popularityThreshold * 10) / 10,
    marginThreshold: Math.round(marginThreshold),
    items: sales.map(({ cost, ...row }) => {
      const unitMargin = (row.revenue - cost) / row.quantity;
      return {
        ...row,
        unitMargin: Math.round(unitMargin),
        marginRate: row.revenue ? (row.revenue - cost) / row.revenue : 0,
        hasCost: cost > 0,
        menuClass: getClass(row.quantity >= popularityThreshold, unitMargin >= marginThreshold),
      };
    }),
  };
}
