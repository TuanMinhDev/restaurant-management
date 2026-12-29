import { endOfStoreDay, startOfStoreDay } from '@restaurant/shared';
import { Prisma } from '../../generated/prisma/client';

export type BranchScope = { in: number[] } | undefined;
export type NumericRow<T extends string> = Record<T, bigint | number | string | null>;

export interface ReportScope {
  branches: BranchScope;
  range: { gte: Date; lte: Date };
}

export const createScope = (branches: BranchScope, from: string, to: string): ReportScope => ({
  branches,
  range: { gte: startOfStoreDay(from), lte: endOfStoreDay(to) },
});

export function matchBranches(column: Prisma.Sql, branches: BranchScope) {
  if (!branches) return Prisma.sql`TRUE`;
  return branches.in.length ? Prisma.sql`${column} IN (${Prisma.join(branches.in)})` : Prisma.sql`FALSE`;
}

export const soldWhere = ({ branches, range }: ReportScope): Prisma.OrderWhereInput => ({
  branchId: branches,
  status: 'COMPLETED',
  paymentStatus: 'PAID',
  completedAt: range,
});

export const soldCondition = ({ branches, range }: ReportScope) => Prisma.sql`
  o.status = 'COMPLETED' AND o.payment_status = 'PAID' AND o.completed_at BETWEEN ${range.gte} AND ${range.lte}
  AND ${matchBranches(Prisma.sql`o.branch_id`, branches)}`;

export const storeDay = (column: Prisma.Sql) =>
  Prisma.sql`DATE_FORMAT(DATE_ADD(${column}, INTERVAL 7 HOUR), '%Y-%m-%d')`;

export const storeHour = (column: Prisma.Sql) => Prisma.sql`HOUR(DATE_ADD(${column}, INTERVAL 7 HOUR))`;
