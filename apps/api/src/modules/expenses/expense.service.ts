import {
  type Expense,
  PERMISSIONS,
  type expenseQuerySchema,
  type expenseSchema,
  formatCurrency,
  getStoreDate,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertCanReview, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';

const EXPENSES_LINK = '/dashboard/expenses';

const expenseInclude = {
  branch: { select: { id: true, name: true } },
  createdBy: personSelect,
  reviewedBy: personSelect,
} satisfies Prisma.ExpenseInclude;

const toExpense = (expense: Prisma.ExpenseGetPayload<{ include: typeof expenseInclude }>): Expense => ({
  id: expense.id,
  branch: expense.branch,
  category: expense.category,
  amount: expense.amount,
  spentOn: expense.spentOn,
  description: expense.description,
  vendor: expense.vendor,
  method: expense.method,
  status: expense.status,
  isFromCashSession: expense.cashMovementId !== null,
  createdBy: toPerson(expense.createdBy),
  reviewedBy: expense.reviewedBy?.fullName ?? null,
  reviewNote: expense.reviewNote,
});

export async function listExpenses(auth: AuthContext, query: z.output<typeof expenseQuerySchema>) {
  const where: Prisma.ExpenseWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    category: query.category,
    status: query.status,
    spentOn: { gte: query.from, lte: query.to },
  };
  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: expenseInclude,
      orderBy: [{ spentOn: 'desc' }, { id: 'desc' }],
      ...toPageArgs(query),
    }),
    prisma.expense.count({ where }),
  ]);
  return toPaginated(expenses.map(toExpense), total, query);
}

export async function createExpense(auth: AuthContext, input: z.output<typeof expenseSchema>) {
  assertBranchAccess(auth, input.branchId);
  if (input.spentOn > getStoreDate()) throw invalidField('spentOn', 'Ngày chi không thể ở tương lai');
  const { id } = await prisma.expense.create({ data: { ...input, createdById: auth.userId } });
  const approvers = await findApproverIds(prisma, input.branchId, PERMISSIONS.EXPENSE_APPROVE);
  await notify({
    userIds: approvers.filter((userId) => userId !== auth.userId),
    title: 'Chi phí chờ duyệt',
    body: `${formatCurrency(input.amount)}, ${input.description}`.slice(0, 255),
    link: EXPENSES_LINK,
  });
  return { id };
}

export async function cancelExpense(auth: AuthContext, id: number) {
  const { count } = await prisma.expense.updateMany({
    where: { id, createdById: auth.userId, status: 'PENDING', cashMovementId: null },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Khoản chi đã được duyệt hoặc đã trừ vào ca tiền');
}

export async function reviewExpense(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const expense = await prisma.expense.findUnique({ where: { id } });
  if (!expense) throw notFound('Không tìm thấy khoản chi');
  assertBranchAccess(auth, expense.branchId);
  assertCanReview(auth, expense.createdById);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.expense.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    if (count === 0) throw conflict('Khoản chi đã được xử lý');
    await recordAudit(tx, auth, {
      action: isApproved ? 'expense.approve' : 'expense.reject',
      entity: 'expense',
      entityId: id,
      after: { category: expense.category, amount: expense.amount, note },
    });
  });
  await notify({
    userIds: [expense.createdById].filter((userId) => userId !== auth.userId),
    title: isApproved ? 'Khoản chi được duyệt' : 'Khoản chi bị từ chối',
    body: `${formatCurrency(expense.amount)}, ${note ?? expense.description}`.slice(0, 255),
    link: EXPENSES_LINK,
  });
}
