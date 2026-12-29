import {
  PERMISSIONS,
  type ShiftSwap,
  type SwapCandidate,
  type requestQuerySchema,
  type reviewSchema,
  type shiftSwapSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertCanReview,
  assertPermission,
  getBranchFilter,
} from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';
import { lockUser } from '../scheduling/assignment.policy';
import { assignmentInclude, toMyShift } from '../scheduling/shift.mapper';
import { assertSwappable } from './swap.policy';

const swapInclude = {
  requester: { select: { id: true, fullName: true } },
  coworker: { select: { id: true, fullName: true } },
  source: { include: assignmentInclude },
  target: { include: assignmentInclude },
} satisfies Prisma.ShiftSwapInclude;

const ACTIVE_STATUSES = ['PENDING_COWORKER', 'PENDING_MANAGER'] as const;
const MY_SWAPS_LINK = '/dashboard/my-work?tab=swap';

const toSwap = (swap: Prisma.ShiftSwapGetPayload<{ include: typeof swapInclude }>): ShiftSwap => ({
  id: swap.id,
  requester: { id: swap.requester.id, name: swap.requester.fullName },
  coworker: { id: swap.coworker.id, name: swap.coworker.fullName },
  source: toMyShift(swap.source),
  target: swap.target && toMyShift(swap.target),
  reason: swap.reason,
  status: swap.status,
  reviewNote: swap.reviewNote,
  createdAt: swap.createdAt.toISOString(),
});

const findAssignment = (db: DbClient, id: number | null) =>
  id === null ? null : db.shiftAssignment.findUnique({ where: { id }, include: assignmentInclude });

const involves = (assignmentIds: number[]): Prisma.ShiftSwapWhereInput => ({
  status: { in: [...ACTIVE_STATUSES] },
  OR: [{ sourceAssignmentId: { in: assignmentIds } }, { targetAssignmentId: { in: assignmentIds } }],
});

async function lockSwap(tx: Prisma.TransactionClient, id: number) {
  const [parties] = await tx.$queryRaw<{ requesterId: number; coworkerId: number }[]>`
    SELECT requester_id AS requesterId, coworker_id AS coworkerId
    FROM shift_swaps WHERE id = ${id} FOR UPDATE`;
  if (!parties) throw notFound('Không tìm thấy yêu cầu đổi ca');
  for (const userId of [parties.requesterId, parties.coworkerId].map(Number).sort((a, b) => a - b)) {
    await lockUser(tx, userId);
  }
  const swap = await tx.shiftSwap.findUnique({ where: { id }, include: swapInclude });
  if (!swap) throw notFound('Không tìm thấy yêu cầu đổi ca');
  return swap;
}

export async function listSwaps(auth: AuthContext, query: z.output<typeof requestQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.SCHEDULE_MANAGE);
  const where: Prisma.ShiftSwapWhereInput = {
    ...(query.scope === 'mine'
      ? { OR: [{ requesterId: auth.userId }, { coworkerId: auth.userId }] }
      : { source: { shift: { schedule: { branchId: getBranchFilter(auth, query.branchId) } } } }),
    ...(query.isPending && { status: query.scope === 'managed' ? 'PENDING_MANAGER' : { in: [...ACTIVE_STATUSES] } }),
  };
  const [swaps, total] = await Promise.all([
    prisma.shiftSwap.findMany({ where, include: swapInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.shiftSwap.count({ where }),
  ]);
  return toPaginated(swaps.map(toSwap), total, query);
}

export async function listSwapCandidates(auth: AuthContext, assignmentId: number): Promise<SwapCandidate[]> {
  const source = await findAssignment(prisma, assignmentId);
  if (!source || source.userId !== auth.userId) throw notFound('Không tìm thấy ca của bạn');
  const users = await prisma.user.findMany({
    where: {
      ...activeStaffWhere(source.shift.schedule.branchId),
      id: { not: auth.userId },
      positions: { some: { positionId: source.positionId } },
      assignments: {
        none: { shift: { startsAt: { lt: source.shift.endsAt }, endsAt: { gt: source.shift.startsAt } } },
      },
      leaveRequests: {
        none: { status: 'APPROVED', startDate: { lte: source.shift.date }, endDate: { gte: source.shift.date } },
      },
    },
    select: {
      id: true,
      fullName: true,
      assignments: {
        where: {
          shiftId: { not: source.shiftId },
          shift: {
            startsAt: { gt: new Date() },
            schedule: { status: 'PUBLISHED', branchId: source.shift.schedule.branchId },
          },
        },
        include: assignmentInclude,
        orderBy: { shift: { startsAt: 'asc' } },
      },
    },
    orderBy: { fullName: 'asc' },
  });
  return users.map(({ id, fullName, assignments }) => ({ id, name: fullName, shifts: assignments.map(toMyShift) }));
}

export async function createSwap(auth: AuthContext, input: z.output<typeof shiftSwapSchema>) {
  const { sourceAssignmentId, targetAssignmentId, coworkerId, reason } = input;
  const { id } = await prisma.$transaction(async (tx) => {
    await lockUser(tx, auth.userId);
    const [source, target] = [
      await findAssignment(tx, sourceAssignmentId),
      await findAssignment(tx, targetAssignmentId),
    ];
    if (!source || source.userId !== auth.userId) throw notFound('Không tìm thấy ca của bạn');
    if (coworkerId === auth.userId) throw conflict('Hãy chọn đồng nghiệp khác');
    if (targetAssignmentId && !target) throw conflict('Ca của đồng nghiệp không còn tồn tại');
    await assertSwappable(tx, { requesterId: auth.userId, coworkerId, source, target });
    if (await tx.shiftSwap.count({ where: involves([source.id]) })) {
      throw conflict('Ca này đang có yêu cầu đổi chờ xử lý');
    }
    return tx.shiftSwap.create({
      data: { requesterId: auth.userId, coworkerId, sourceAssignmentId, targetAssignmentId, reason },
    });
  });
  await notify({
    userIds: [coworkerId],
    title: 'Đề nghị đổi ca',
    body: `${auth.fullName}: ${reason}`,
    link: MY_SWAPS_LINK,
  });
  return { id };
}

export async function cancelSwap(auth: AuthContext, id: number) {
  const { count } = await prisma.shiftSwap.updateMany({
    where: { id, requesterId: auth.userId, status: { in: [...ACTIVE_STATUSES] } },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Yêu cầu đã được xử lý, không thể hủy');
}

export async function respondToSwap(auth: AuthContext, id: number, isAccepted: boolean) {
  const swap = await prisma.$transaction(async (tx) => {
    const current = await lockSwap(tx, id);
    if (current.coworkerId !== auth.userId) throw notFound('Không tìm thấy yêu cầu đổi ca');
    if (current.status !== 'PENDING_COWORKER') throw conflict('Yêu cầu đã được xử lý', 'SWAP_CHANGED');
    if (isAccepted) await assertSwappable(tx, current);
    await tx.shiftSwap.update({ where: { id }, data: { status: isAccepted ? 'PENDING_MANAGER' : 'DECLINED' } });
    return current;
  });
  const reviewers = isAccepted
    ? await findBranchUserIds(prisma, swap.source.shift.schedule.branchId, PERMISSIONS.SCHEDULE_MANAGE)
    : [];
  await notify({
    userIds: [swap.requesterId],
    title: isAccepted ? 'Đồng nghiệp đã đồng ý đổi ca' : 'Đồng nghiệp từ chối đổi ca',
    body: isAccepted ? 'Yêu cầu đang chờ quản lý duyệt' : swap.coworker.fullName,
    link: MY_SWAPS_LINK,
  });
  await notify({
    userIds: reviewers.filter((userId) => userId !== swap.requesterId && userId !== swap.coworkerId),
    title: 'Yêu cầu đổi ca chờ duyệt',
    body: `${swap.requester.fullName} đổi với ${swap.coworker.fullName}`,
    link: '/dashboard/requests?tab=swap',
  });
}

export async function reviewSwap(auth: AuthContext, id: number, { isApproved, note }: z.output<typeof reviewSchema>) {
  const swap = await prisma.$transaction(async (tx) => {
    const current = await lockSwap(tx, id);
    assertBranchAccess(auth, current.source.shift.schedule.branchId);
    assertCanReview(auth, current.requesterId);
    assertCanReview(auth, current.coworkerId);
    if (current.status !== 'PENDING_MANAGER') throw conflict('Yêu cầu đã được xử lý', 'SWAP_CHANGED');
    if (isApproved) {
      await assertSwappable(tx, current);
      const moves = [
        { assignment: current.source, userId: current.coworkerId },
        ...(current.target ? [{ assignment: current.target, userId: current.requesterId }] : []),
      ];
      for (const { assignment, userId } of moves) {
        await tx.shiftAssignment.update({ where: { id: assignment.id }, data: { userId, acknowledgedAt: null } });
      }
      await tx.shiftSwap.updateMany({
        where: { id: { not: id }, ...involves(moves.map(({ assignment }) => assignment.id)) },
        data: { status: 'CANCELLED' },
      });
    }
    await tx.shiftSwap.update({
      where: { id },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    await recordAudit(tx, auth, {
      action: isApproved ? 'swap.approve' : 'swap.reject',
      entity: 'shift_swap',
      entityId: id,
      after: {
        requester: current.requester.fullName,
        coworker: current.coworker.fullName,
        sourceAssignmentId: current.sourceAssignmentId,
        targetAssignmentId: current.targetAssignmentId,
        note,
      },
    });
    return current;
  });
  await notify({
    userIds: [swap.requesterId, swap.coworkerId],
    title: isApproved ? 'Đổi ca đã được duyệt' : 'Đổi ca bị từ chối',
    body: note ?? `${swap.requester.fullName} và ${swap.coworker.fullName}`,
    link: MY_SWAPS_LINK,
  });
}
