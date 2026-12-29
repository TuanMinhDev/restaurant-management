import {
  type CashSessionDetail,
  PERMISSIONS,
  type cashMovementSchema,
  type cashSessionQuerySchema,
  type closeCashSessionSchema,
  formatCurrency,
  getStoreDate,
  type openCashSessionSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertCanReview, can, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect } from '../../lib/person';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import {
  cashSessionInclude,
  getCashTotals,
  getOpenKey,
  requireCashSession,
  toCashSession,
} from './cash-session.repository';

const CASHIER_LINK = '/dashboard/cashier?tab=history';

const movementInclude = {
  createdBy: personSelect,
  expense: { select: { category: true } },
} satisfies Prisma.CashMovementInclude;

async function loadDetail(where: Prisma.CashSessionWhereInput): Promise<CashSessionDetail | null> {
  const session = await prisma.cashSession.findFirst({
    where,
    include: { ...cashSessionInclude, movements: { include: movementInclude, orderBy: { id: 'desc' } } },
  });
  if (!session) return null;
  return {
    ...toCashSession(session),
    totals: await getCashTotals(prisma, session.id, session.openingFloat),
    movements: session.movements.map(({ id, kind, amount, reason, expense, createdBy, createdAt }) => ({
      id,
      kind,
      amount,
      reason,
      expenseCategory: expense?.category ?? null,
      createdBy: createdBy.fullName,
      createdAt: createdAt.toISOString(),
    })),
  };
}

export const getCurrentSession = (auth: AuthContext, branchId: number) =>
  loadDetail({ openKey: getOpenKey(branchId, auth.userId) });

const ownSessions = (auth: AuthContext): Prisma.CashSessionWhereInput =>
  can(auth, PERMISSIONS.CASH_MANAGE) ? {} : { cashierId: auth.userId };

export async function getCashSession(auth: AuthContext, id: number) {
  const session = await loadDetail({ id, branchId: getBranchFilter(auth), ...ownSessions(auth) });
  if (!session) throw notFound('Không tìm thấy ca tiền');
  return session;
}

export async function listCashSessions(auth: AuthContext, query: z.output<typeof cashSessionQuerySchema>) {
  const where: Prisma.CashSessionWhereInput = { branchId: getBranchFilter(auth, query.branchId), ...ownSessions(auth) };
  const [sessions, total] = await Promise.all([
    prisma.cashSession.findMany({ where, include: cashSessionInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.cashSession.count({ where }),
  ]);
  return toPaginated(sessions.map(toCashSession), total, query);
}

export async function openCashSession(
  auth: AuthContext,
  { branchId, openingFloat }: z.output<typeof openCashSessionSchema>,
) {
  assertBranchAccess(auth, branchId);
  try {
    const { id } = await prisma.cashSession.create({
      data: { branchId, openingFloat, cashierId: auth.userId, openKey: getOpenKey(branchId, auth.userId) },
    });
    return { id };
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Bạn đang có ca tiền mở tại chi nhánh này');
    throw error;
  }
}

export async function addCashMovement(
  auth: AuthContext,
  branchId: number,
  { kind, amount, reason, expenseCategory }: z.output<typeof cashMovementSchema>,
) {
  if (kind === 'CASH_IN' && expenseCategory) throw invalidField('expenseCategory', 'Khoản thu không có nhóm chi phí');
  const isPendingExpense = await prisma.$transaction(async (tx) => {
    const sessionId = await requireCashSession(tx, branchId, auth.userId);
    if (kind === 'CASH_OUT') {
      const session = await tx.cashSession.findUniqueOrThrow({ where: { id: sessionId } });
      const { expectedCash } = await getCashTotals(tx, sessionId, session.openingFloat);
      if (amount > expectedCash) throw invalidField('amount', `Trong két còn ${formatCurrency(expectedCash)}`);
    }
    const movement = await tx.cashMovement.create({
      data: { sessionId, kind, amount, reason, createdById: auth.userId },
    });
    if (!expenseCategory) return false;
    await tx.expense.create({
      data: {
        branchId,
        category: expenseCategory,
        amount,
        spentOn: getStoreDate(),
        description: reason,
        method: 'CASH',
        cashMovementId: movement.id,
        createdById: auth.userId,
      },
    });
    return true;
  });
  if (!isPendingExpense) return;
  const approvers = await findApproverIds(prisma, branchId, PERMISSIONS.EXPENSE_APPROVE);
  await notify({
    userIds: approvers.filter((id) => id !== auth.userId),
    title: 'Chi phí chờ duyệt',
    body: `${formatCurrency(amount)}, ${reason}`.slice(0, 255),
    link: '/dashboard/expenses',
  });
}

export async function closeCashSession(
  auth: AuthContext,
  branchId: number,
  { countedCash, note }: z.output<typeof closeCashSessionSchema>,
) {
  const { id, difference } = await prisma.$transaction(async (tx) => {
    const sessionId = await requireCashSession(tx, branchId, auth.userId);
    const session = await tx.cashSession.findUniqueOrThrow({ where: { id: sessionId } });
    const { expectedCash } = await getCashTotals(tx, sessionId, session.openingFloat);
    const gap = countedCash - expectedCash;
    if (gap !== 0 && !note) {
      throw invalidField('note', `Tiền ${gap > 0 ? 'thừa' : 'thiếu'} ${formatCurrency(Math.abs(gap))}, hãy ghi lý do`);
    }
    await tx.cashSession.update({
      where: { id: sessionId },
      data: { status: 'CLOSED', openKey: null, expectedCash, countedCash, note, closedAt: new Date() },
    });
    await recordAudit(tx, auth, {
      action: 'cash_session.close',
      entity: 'cash_session',
      entityId: sessionId,
      after: { expectedCash, countedCash, difference: gap, note },
    });
    return { id: sessionId, difference: gap };
  });
  const reviewers = await findApproverIds(prisma, branchId, PERMISSIONS.CASH_MANAGE);
  await notify({
    userIds: reviewers.filter((userId) => userId !== auth.userId),
    title: difference === 0 ? 'Ca tiền chờ duyệt' : 'Ca tiền bị lệch',
    body:
      difference === 0
        ? `${auth.fullName} đã chốt ca, tiền khớp`
        : `${auth.fullName} chốt ca, ${difference > 0 ? 'thừa' : 'thiếu'} ${formatCurrency(Math.abs(difference))}`,
    link: CASHIER_LINK,
  });
  return { id, difference };
}

export async function reviewCashSession(auth: AuthContext, id: number, note: string | null) {
  await prisma.$transaction(async (tx) => {
    const session = await tx.cashSession.findUnique({ where: { id } });
    if (!session) throw notFound('Không tìm thấy ca tiền');
    assertBranchAccess(auth, session.branchId);
    assertCanReview(auth, session.cashierId);
    const { count } = await tx.cashSession.updateMany({
      where: { id, status: 'CLOSED' },
      data: { status: 'REVIEWED', reviewedById: auth.userId, reviewNote: note, reviewedAt: new Date() },
    });
    if (count === 0) throw conflict('Ca tiền chưa chốt hoặc đã được duyệt');
    await recordAudit(tx, auth, {
      action: 'cash_session.review',
      entity: 'cash_session',
      entityId: id,
      after: { note },
    });
  });
}
