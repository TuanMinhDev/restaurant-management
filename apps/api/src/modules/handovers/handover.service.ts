import {
  type Handover,
  PERMISSIONS,
  type handoverQuerySchema,
  type handoverResponseSchema,
  type handoverSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertBranchMember,
  assertCanReview,
  can,
  getBranchFilter,
} from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';

const HANDOVERS_LINK = '/dashboard/handovers';

const personSelect = { select: { id: true, fullName: true } } as const;

const handoverInclude = {
  branch: { select: { id: true, name: true } },
  fromUser: personSelect,
  toUser: personSelect,
  reviewedBy: personSelect,
} satisfies Prisma.HandoverInclude;

const toHandover = (handover: Prisma.HandoverGetPayload<{ include: typeof handoverInclude }>): Handover => ({
  id: handover.id,
  branch: handover.branch,
  fromUser: { id: handover.fromUser.id, name: handover.fromUser.fullName },
  toUser: { id: handover.toUser.id, name: handover.toUser.fullName },
  shiftName: handover.shiftName,
  openingCash: handover.openingCash,
  closingCash: handover.closingCash,
  openOrderCodes: handover.openOrderCodes as string[],
  inventoryNote: handover.inventoryNote,
  equipmentNote: handover.equipmentNote,
  issueNote: handover.issueNote,
  status: handover.status,
  responseNote: handover.responseNote,
  respondedAt: handover.respondedAt?.toISOString() ?? null,
  reviewedBy: handover.reviewedBy?.fullName ?? null,
  reviewNote: handover.reviewNote,
  reviewedAt: handover.reviewedAt?.toISOString() ?? null,
  createdAt: handover.createdAt.toISOString(),
});

export async function listHandovers(auth: AuthContext, query: z.output<typeof handoverQuerySchema>) {
  const where: Prisma.HandoverWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    ...(!can(auth, PERMISSIONS.HANDOVER_VIEW) && { OR: [{ fromUserId: auth.userId }, { toUserId: auth.userId }] }),
  };
  const [handovers, total] = await Promise.all([
    prisma.handover.findMany({ where, include: handoverInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.handover.count({ where }),
  ]);
  return toPaginated(handovers.map(toHandover), total, query);
}

export async function createHandover(auth: AuthContext, input: z.output<typeof handoverSchema>) {
  assertBranchMember(auth, input.branchId);
  const receiver = await prisma.user.count({ where: { ...activeStaffWhere(input.branchId), id: input.toUserId } });
  if (!receiver || input.toUserId === auth.userId) throw invalidField('toUserId', 'Chọn người nhận ca khác');
  const openOrders = await prisma.order.findMany({
    where: { branchId: input.branchId, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
    select: { code: true },
    orderBy: { id: 'asc' },
  });
  const { id } = await prisma.handover.create({
    data: { ...input, fromUserId: auth.userId, openOrderCodes: openOrders.map(({ code }) => code) },
  });
  await notify({
    userIds: [input.toUserId],
    title: 'Bạn có biên bản bàn giao ca',
    body: `${auth.fullName} bàn giao ${input.shiftName}`,
    link: HANDOVERS_LINK,
  });
  return { id };
}

export async function respondToHandover(
  auth: AuthContext,
  id: number,
  { isAccepted, note }: z.output<typeof handoverResponseSchema>,
) {
  const { count } = await prisma.handover.updateMany({
    where: { id, toUserId: auth.userId, status: 'PENDING' },
    data: { status: isAccepted ? 'ACCEPTED' : 'DISPUTED', responseNote: note, respondedAt: new Date() },
  });
  if (count === 0) throw conflict('Biên bản đã được phản hồi hoặc không dành cho bạn');
  const handover = await prisma.handover.findUniqueOrThrow({ where: { id } });
  const managers = isAccepted ? [] : await findBranchUserIds(prisma, handover.branchId, PERMISSIONS.HANDOVER_VIEW);
  await notify({
    userIds: [handover.fromUserId, ...managers].filter((userId) => userId !== auth.userId),
    title: isAccepted ? 'Ca đã được nhận bàn giao' : 'Bàn giao ca chưa khớp',
    body: note ?? `${auth.fullName} đã nhận ${handover.shiftName}`,
    link: HANDOVERS_LINK,
  });
}

export async function reviewHandover(auth: AuthContext, id: number, note: string | null) {
  await prisma.$transaction(async (tx) => {
    const handover = await tx.handover.findUnique({ where: { id } });
    if (!handover) throw notFound('Không tìm thấy biên bản');
    assertBranchAccess(auth, handover.branchId);
    assertCanReview(auth, handover.fromUserId);
    assertCanReview(auth, handover.toUserId);
    const { count } = await tx.handover.updateMany({
      where: { id, status: { not: 'PENDING' }, reviewedAt: null },
      data: { reviewedById: auth.userId, reviewNote: note, reviewedAt: new Date() },
    });
    if (count === 0) throw conflict('Biên bản đang chờ người nhận hoặc đã được xác nhận');
    await recordAudit(tx, auth, {
      action: 'handover.review',
      entity: 'handover',
      entityId: id,
      after: { status: handover.status, note },
    });
  });
}
