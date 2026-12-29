import {
  type FinanceReport,
  type ProfitFigures,
  addDays,
  getMonthRange,
  type monthlyReportQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { Prisma, type StockMovement } from '../../generated/prisma/client';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { type BranchScope, type NumericRow, createScope, matchBranches, soldWhere } from './report.scope';

const USAGE: StockMovement[] = ['SALE', 'REMAKE'];
const LOSSES: StockMovement[] = ['DAMAGED', 'EXPIRED', 'INTERNAL', 'STOCKTAKE'];
const SETTLED_PAYROLL = { in: ['APPROVED' as const, 'PAID' as const] };

type CostRow = { branchId: number } & NumericRow<'amount'>;

const sumStock = (branches: BranchScope, { gte, lte }: { gte: Date; lte: Date }, movements: StockMovement[]) =>
  prisma.$queryRaw<CostRow[]>`
    SELECT w.branch_id AS branchId, -SUM(t.value) AS amount
    FROM stock_transactions t JOIN warehouses w ON w.id = t.warehouse_id
    WHERE t.created_at BETWEEN ${gte} AND ${lte} AND t.movement IN (${Prisma.join(movements)})
      AND w.branch_id IS NOT NULL AND ${matchBranches(Prisma.sql`w.branch_id`, branches)}
    GROUP BY w.branch_id`;

async function getMonthlyFigures(branches: BranchScope, month: string) {
  const { from, to } = getMonthRange(month);
  const scope = createScope(branches, from, to);
  const [sales, usage, losses, payrolls, advances, expenses] = await Promise.all([
    prisma.order.groupBy({ by: ['branchId'], where: soldWhere(scope), _sum: { total: true } }),
    sumStock(branches, scope.range, USAGE),
    sumStock(branches, scope.range, LOSSES),
    prisma.payroll.findMany({ where: { branchId: branches, month, status: SETTLED_PAYROLL } }),
    prisma.payrollAdjustment.groupBy({
      by: ['branchId'],
      where: { branchId: branches, month, kind: 'ADVANCE', status: 'APPROVED' },
      _sum: { amount: true },
    }),
    prisma.expense.groupBy({
      by: ['branchId', 'category'],
      where: { branchId: branches, status: 'APPROVED', spentOn: { gte: from, lte: to } },
      _sum: { amount: true },
    }),
  ]);
  const getFigures = (branchId: number): ProfitFigures => {
    const read = (rows: CostRow[]) => Number(rows.find((row) => row.branchId === branchId)?.amount ?? 0);
    const revenue = sales.find((row) => row.branchId === branchId)?._sum.total ?? 0;
    const ingredientCost = read(usage);
    const stockLoss = read(losses);
    const payroll = payrolls.find((row) => row.branchId === branchId);
    const paidAhead = advances.find((row) => row.branchId === branchId)?._sum.amount ?? 0;
    const payrollCost = payroll ? payroll.total + paidAhead : 0;
    const expenseCost = expenses
      .filter((row) => row.branchId === branchId)
      .reduce((sum, row) => sum + (row._sum.amount ?? 0), 0);
    return {
      revenue,
      ingredientCost,
      grossProfit: revenue - ingredientCost,
      stockLoss,
      payroll: payrollCost,
      expenses: expenseCost,
      netProfit: revenue - ingredientCost - stockLoss - payrollCost - expenseCost,
    };
  };
  return { getFigures, expenses, payrollBranchIds: payrolls.map(({ branchId }) => branchId) };
}

function sumFigures(rows: ProfitFigures[]): ProfitFigures {
  const add = (key: keyof ProfitFigures) => rows.reduce((sum, row) => sum + row[key], 0);
  return {
    revenue: add('revenue'),
    ingredientCost: add('ingredientCost'),
    grossProfit: add('grossProfit'),
    stockLoss: add('stockLoss'),
    payroll: add('payroll'),
    expenses: add('expenses'),
    netProfit: add('netProfit'),
  };
}

export async function getFinanceReport(
  auth: AuthContext,
  { branchId, month }: z.output<typeof monthlyReportQuerySchema>,
): Promise<FinanceReport> {
  const branches = getBranchFilter(auth, branchId);
  const { from, to } = getMonthRange(month);
  const [records, current, previous, pending] = await Promise.all([
    prisma.branch.findMany({ where: { id: branches }, select: { id: true, name: true }, orderBy: { id: 'asc' } }),
    getMonthlyFigures(branches, month),
    getMonthlyFigures(branches, addDays(from, -1).slice(0, 7)),
    prisma.expense.aggregate({
      where: { branchId: branches, status: 'PENDING', spentOn: { gte: from, lte: to } },
      _sum: { amount: true },
    }),
  ]);
  const rows = records.map((branch) => ({ branch, ...current.getFigures(branch.id) }));
  const byCategory = Map.groupBy(current.expenses, ({ category }) => category);
  return {
    current: sumFigures(rows),
    previous: sumFigures(records.map(({ id }) => previous.getFigures(id))),
    expensesByCategory: [...byCategory]
      .map(([category, items]) => ({ category, amount: items.reduce((sum, row) => sum + (row._sum.amount ?? 0), 0) }))
      .sort((left, right) => right.amount - left.amount),
    branches: rows,
    missingPayrolls: records.filter(({ id }) => !current.payrollBranchIds.includes(id)).map(({ name }) => name),
    pendingExpenses: pending._sum.amount ?? 0,
  };
}
