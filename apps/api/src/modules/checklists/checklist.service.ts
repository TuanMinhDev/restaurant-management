import {
  type DailyChecklist,
  PERMISSIONS,
  type checklistCheckSchema,
  type checklistQuerySchema,
  getBusinessDate,
  toBusinessDateTime,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { conflict, forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, can } from '../../lib/auth-context';

export async function listDailyChecklists(
  auth: AuthContext,
  { branchId, date }: z.output<typeof checklistQuerySchema>,
): Promise<DailyChecklist[]> {
  assertBranchAccess(auth, branchId);
  const doneOnDate = { checks: { some: { date } } };
  const isCurrent = date >= getBusinessDate();
  const templates = await prisma.checklistTemplate.findMany({
    where: { branchId, OR: [...(isCurrent ? [{ isActive: true }] : []), { items: { some: doneOnDate } }] },
    include: {
      items: {
        where: { OR: [{ isActive: true }, doneOnDate] },
        include: { checks: { where: { date }, include: { user: { select: { fullName: true } } } } },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: [{ moment: 'asc' }, { id: 'asc' }],
  });
  const now = new Date();
  return templates.map(({ id, name, moment, dueTime, items }) => ({
    id,
    name,
    moment,
    dueTime,
    isOverdue:
      dueTime !== null &&
      toBusinessDateTime(date, dueTime) < now &&
      items.some(({ isActive, checks }) => isActive && checks.length === 0),
    items: items.map(({ id: itemId, label, checks }) => ({
      id: itemId,
      label,
      check: checks[0]
        ? {
            userId: checks[0].userId,
            fullName: checks[0].user.fullName,
            checkedAt: checks[0].checkedAt.toISOString(),
            note: checks[0].note,
          }
        : null,
    })),
  }));
}

export async function setItemCheck(
  auth: AuthContext,
  itemId: number,
  { isChecked, note }: z.output<typeof checklistCheckSchema>,
) {
  const item = await prisma.checklistItem.findUnique({ where: { id: itemId }, include: { template: true } });
  if (!item?.isActive || !item.template.isActive) throw notFound('Việc này không còn trong checklist');
  assertBranchAccess(auth, item.template.branchId);
  const key = { itemId, date: getBusinessDate() };
  if (isChecked) {
    const { count } = await prisma.checklistCheck.createMany({
      data: [{ ...key, userId: auth.userId, note }],
      skipDuplicates: true,
    });
    if (count === 0) throw conflict('Việc này đã có người đánh dấu xong');
    return;
  }
  const { count } = await prisma.checklistCheck.deleteMany({
    where: { ...key, ...(!can(auth, PERMISSIONS.CHECKLIST_MANAGE) && { userId: auth.userId }) },
  });
  if (count === 0) throw forbidden('Chỉ người đã làm hoặc quản lý mới bỏ đánh dấu được');
}
