import {
  LEAVE_TYPE_LABELS,
  type LeaveRequest,
  PERMISSIONS,
  getStoreDate,
  type leaveRequestSchema,
  type requestQuerySchema,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest, conflict, forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, assertCanReview, assertPermission, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import { lockUser } from '../scheduling/assignment.policy';

const leaveInclude = { user: { select: { id: true, fullName: true } } } satisfies Prisma.LeaveRequestInclude;

type LeaveRecord = Prisma.LeaveRequestGetPayload<{ include: typeof leaveInclude }>;
type LeavePeriod = Pick<LeaveRecord, 'userId' | 'startDate' | 'endDate'>;

const affectedAssignments = ({ userId, startDate, endDate }: LeavePeriod): Prisma.ShiftAssignmentWhereInput => ({
  userId,
  attendance: null,
  requests: { none: {} },
  shift: { date: { gte: startDate, lte: endDate }, endsAt: { gt: new Date() } },
});

const toLeaveRequest = async (leave: LeaveRecord): Promise<LeaveRequest> => ({
  id: leave.id,
  employee: { id: leave.user.id, name: leave.user.fullName },
  type: leave.type,
  startDate: leave.startDate,
  endDate: leave.endDate,
  reason: leave.reason,
  status: leave.status,
  reviewNote: leave.reviewNote,
  affectedShifts:
    leave.status === 'PENDING' ? await prisma.shiftAssignment.count({ where: affectedAssignments(leave) }) : 0,
  createdAt: leave.createdAt.toISOString(),
});

const managedBy = (auth: AuthContext, branchId?: number): Prisma.LeaveRequestWhereInput => ({
  user: { branches: { some: { branchId: getBranchFilter(auth, branchId) } } },
});

export async function listLeaveRequests(auth: AuthContext, query: z.output<typeof requestQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.LEAVE_REVIEW);
  const where: Prisma.LeaveRequestWhereInput = {
    ...(query.scope === 'mine' ? { userId: auth.userId } : managedBy(auth, query.branchId)),
    ...(query.isPending && { status: 'PENDING' }),
  };
  const [requests, total] = await Promise.all([
    prisma.leaveRequest.findMany({ where, include: leaveInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.leaveRequest.count({ where }),
  ]);
  return toPaginated(await Promise.all(requests.map(toLeaveRequest)), total, query);
}

async function findReviewers(db: DbClient, auth: AuthContext) {
  const groups = await Promise.all(
    auth.branchIds.map((branchId) => findBranchUserIds(db, branchId, PERMISSIONS.LEAVE_REVIEW)),
  );
  return groups.flat().filter((id) => id !== auth.userId);
}

export async function createLeaveRequest(auth: AuthContext, input: z.output<typeof leaveRequestSchema>) {
  if (auth.branchIds.length === 0) throw forbidden('Chỉ nhân viên chi nhánh mới gửi được đơn nghỉ');
  if (input.startDate < getStoreDate()) throw badRequest('Không thể xin nghỉ cho ngày đã qua');
  const { id } = await prisma.$transaction(async (tx) => {
    await lockUser(tx, auth.userId);
    const overlapping = await tx.leaveRequest.count({
      where: {
        userId: auth.userId,
        status: { in: ['PENDING', 'APPROVED'] },
        startDate: { lte: input.endDate },
        endDate: { gte: input.startDate },
      },
    });
    if (overlapping) throw conflict('Bạn đã có đơn nghỉ trùng khoảng ngày này');
    return tx.leaveRequest.create({ data: { ...input, userId: auth.userId } });
  });
  await notify({
    userIds: await findReviewers(prisma, auth),
    title: 'Đơn xin nghỉ mới',
    body: `${auth.fullName}: ${LEAVE_TYPE_LABELS[input.type]}, ${input.startDate} đến ${input.endDate}`,
    link: '/dashboard/requests?tab=leave',
  });
  return { id };
}

export async function cancelLeaveRequest(auth: AuthContext, id: number) {
  const { count } = await prisma.leaveRequest.updateMany({
    where: { id, userId: auth.userId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Đơn đã được xử lý, không thể hủy');
}

export async function reviewLeaveRequest(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const request = await prisma.leaveRequest.findFirst({ where: { id, ...managedBy(auth) } });
  if (!request) throw notFound('Không tìm thấy đơn nghỉ');
  assertCanReview(auth, request.userId);

  const removedShifts = await prisma.$transaction(async (tx) => {
    await lockUser(tx, request.userId);
    const { count } = await tx.leaveRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    if (count === 0) throw conflict('Đơn đã được xử lý');
    let removed = 0;
    if (isApproved) {
      const assignments = await tx.shiftAssignment.findMany({ where: affectedAssignments(request) });
      const shiftIds = assignments.map(({ shiftId }) => shiftId);
      await tx.shiftRegistration.updateMany({
        where: { userId: request.userId, shiftId: { in: shiftIds } },
        data: { status: 'REJECTED' },
      });
      await tx.shiftAssignment.deleteMany({ where: { id: { in: assignments.map((item) => item.id) } } });
      removed = assignments.length;
    }
    await recordAudit(tx, auth, {
      action: isApproved ? 'leave.approve' : 'leave.reject',
      entity: 'leave_request',
      entityId: id,
      after: { userId: request.userId, note, removedShifts: removed },
    });
    return removed;
  });
  await notify({
    userIds: [request.userId],
    title: isApproved ? 'Đơn nghỉ được duyệt' : 'Đơn nghỉ bị từ chối',
    body: note ?? `${request.startDate} đến ${request.endDate}`,
    link: '/dashboard/my-work?tab=leave',
  });
  return { removedShifts };
}
