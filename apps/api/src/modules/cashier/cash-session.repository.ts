import type { CashSession, CashTotals } from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';
import { toIso } from '../../lib/iso-date';
import { personSelect, toPerson } from '../../lib/person';

export const getOpenKey = (branchId: number, cashierId: number) => `${branchId}:${cashierId}`;

export const cashSessionInclude = {
  branch: { select: { id: true, name: true } },
  cashier: personSelect,
  reviewedBy: personSelect,
} satisfies Prisma.CashSessionInclude;

export async function lockOpenCashSession(tx: DbClient, branchId: number, cashierId: number) {
  const [row] = await tx.$queryRaw<{ id: number }[]>`
    SELECT id FROM cash_sessions WHERE open_key = ${getOpenKey(branchId, cashierId)} FOR UPDATE`;
  return row?.id ?? null;
}

export async function requireCashSession(tx: DbClient, branchId: number, cashierId: number) {
  const id = await lockOpenCashSession(tx, branchId, cashierId);
  if (!id) throw conflict('Hãy mở ca tiền trước khi thu, chi tiền mặt', 'CASH_SESSION_REQUIRED');
  return id;
}

export async function getCashTotals(db: DbClient, sessionId: number, openingFloat: number): Promise<CashTotals> {
  const [payments, movements] = await Promise.all([
    db.payment.groupBy({
      by: ['kind', 'method'],
      where: { cashSessionId: sessionId },
      _sum: { amount: true },
      _count: true,
    }),
    db.cashMovement.groupBy({ by: ['kind'], where: { sessionId }, _sum: { amount: true } }),
  ]);
  const sumPayments = (kind: 'CHARGE' | 'REFUND', method: 'CASH' | 'BANK_TRANSFER') =>
    payments.find((row) => row.kind === kind && row.method === method)?._sum.amount ?? 0;
  const sumMovements = (kind: 'CASH_IN' | 'CASH_OUT') => movements.find((row) => row.kind === kind)?._sum.amount ?? 0;
  const totals = {
    cashSales: sumPayments('CHARGE', 'CASH'),
    cashRefunds: sumPayments('REFUND', 'CASH'),
    transferSales: sumPayments('CHARGE', 'BANK_TRANSFER') - sumPayments('REFUND', 'BANK_TRANSFER'),
    cashIn: sumMovements('CASH_IN'),
    cashOut: sumMovements('CASH_OUT'),
  };
  return {
    ...totals,
    expectedCash: openingFloat + totals.cashSales - totals.cashRefunds + totals.cashIn - totals.cashOut,
    paymentCount: payments.reduce((sum, { kind, _count }) => sum + (kind === 'CHARGE' ? _count : 0), 0),
  };
}

export const toCashSession = (
  session: Prisma.CashSessionGetPayload<{ include: typeof cashSessionInclude }>,
): CashSession => ({
  id: session.id,
  branch: session.branch,
  cashier: toPerson(session.cashier),
  status: session.status,
  openingFloat: session.openingFloat,
  expectedCash: session.expectedCash,
  countedCash: session.countedCash,
  difference:
    session.countedCash === null || session.expectedCash === null ? null : session.countedCash - session.expectedCash,
  note: session.note,
  reviewedBy: session.reviewedBy?.fullName ?? null,
  reviewNote: session.reviewNote,
  openedAt: session.openedAt.toISOString(),
  closedAt: toIso(session.closedAt),
});
