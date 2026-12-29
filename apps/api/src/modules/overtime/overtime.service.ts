import {
  type OvertimeRequest,
  PERMISSIONS,
  diffMinutes,
  formatMinutes,
  getMonthRange,
  type overtimeSchema,
  type requestQuerySchema,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertCanReview,
  assertPermission,
  getBranchFilter,
} from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { lockAssignment } from '../attendance/attendance.repository';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import { assignmentInclude, toMyShift } from '../scheduling/shift.mapper';
import { assertMonthOpen } from '../timesheets/timesheet.guard';

const overtimeInclude = {
  user: personSelect,
  assignment: { include: assignmentInclude },
} satisfies Prisma.OvertimeRequestInclude;

const toOvertime = (
  request: Prisma.OvertimeRequestGetPayload<{ include: typeof overtimeInclude }>,
): OvertimeRequest => ({
  id: request.id,
  employee: toPerson(request.user),
  shift: toMyShift(request.assignment),
  minutes: request.minutes,
  reason: request.reason,
  status: request.status,
  reviewNote: request.reviewNote,
  createdAt: request.createdAt.toISOString(),
});

export const overtimeScope = (branchId: number, month: string): Prisma.OvertimeRequestWhereInput => {
  const { from, to } = getMonthRange(month);
  return { assignment: { shift: { date: { gte: from, lte: to }, schedule: { branchId } } } };
};

export const countPendingOvertime = (db: DbClient, branchId: number, month: string) =>
  db.overtimeRequest.count({ where: { ...overtimeScope(branchId, month), status: 'PENDING' } });

export async function listOvertime(auth: AuthContext, query: z.output<typeof requestQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.ATTENDANCE_MANAGE);
  const where: Prisma.OvertimeRequestWhereInput = {
    ...(query.scope === 'mine'
      ? { userId: auth.userId }
      : { assignment: { shift: { schedule: { branchId: getBranchFilter(auth, query.branchId) } } } }),
    ...(query.isPending && { status: 'PENDING' }),
  };
  const [requests, total] = await Promise.all([
    prisma.overtimeRequest.findMany({ where, include: overtimeInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.overtimeRequest.count({ where }),
  ]);
  return toPaginated(requests.map(toOvertime), total, query);
}

export async function createOvertime(auth: AuthContext, input: z.output<typeof overtimeSchema>) {
  const { id, branchId } = await prisma.$transaction(async (tx) => {
    const { userId, attendance, shift } = await lockAssignment(tx, input.assignmentId);
    if (userId !== auth.userId) throw notFound('Không tìm thấy ca làm');
    await assertMonthOpen(tx, shift.schedule.branchId, shift.date);
    if (!attendance?.checkOutAt) throw conflict('Hãy ra ca trước khi gửi giờ làm thêm');
    const available = diffMinutes(shift.endsAt, attendance.checkOutAt);
    if (input.minutes > available) {
      throw invalidField(
        'minutes',
        available > 0
          ? `Bạn ra ca sau giờ kết thúc ${formatMinutes(available)}`
          : 'Bạn không ra ca trễ hơn giờ kết thúc',
      );
    }
    const existing = await tx.overtimeRequest.count({
      where: { assignmentId: input.assignmentId, status: { in: ['PENDING', 'APPROVED'] } },
    });
    if (existing) throw conflict('Ca này đã có yêu cầu làm thêm');
    const request = await tx.overtimeRequest.create({ data: { ...input, userId } });
    return { id: request.id, branchId: shift.schedule.branchId };
  });
  const reviewers = await findBranchUserIds(prisma, branchId, PERMISSIONS.ATTENDANCE_MANAGE);
  await notify({
    userIds: reviewers.filter((userId) => userId !== auth.userId),
    title: 'Yêu cầu làm thêm chờ duyệt',
    body: `${auth.fullName}, ${formatMinutes(input.minutes)}`,
    link: '/dashboard/requests?tab=overtime',
  });
  return { id };
}

export async function cancelOvertime(auth: AuthContext, id: number) {
  const { count } = await prisma.overtimeRequest.updateMany({
    where: { id, userId: auth.userId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Yêu cầu đã được xử lý, không thể hủy');
}

export async function reviewOvertime(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const request = await prisma.overtimeRequest.findUnique({ where: { id } });
  if (!request) throw notFound('Không tìm thấy yêu cầu');
  await prisma.$transaction(async (tx) => {
    const { shift } = await lockAssignment(tx, request.assignmentId);
    assertBranchAccess(auth, shift.schedule.branchId);
    assertCanReview(auth, request.userId);
    await assertMonthOpen(tx, shift.schedule.branchId, shift.date);
    const { count } = await tx.overtimeRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    if (count === 0) throw conflict('Yêu cầu đã được xử lý');
    await recordAudit(tx, auth, {
      action: isApproved ? 'overtime.approve' : 'overtime.reject',
      entity: 'overtime_request',
      entityId: id,
      after: { userId: request.userId, minutes: request.minutes, note },
    });
  });
  await notify({
    userIds: [request.userId],
    title: isApproved ? 'Giờ làm thêm được duyệt' : 'Giờ làm thêm bị từ chối',
    body: note ?? formatMinutes(request.minutes),
    link: '/dashboard/my-work?tab=overtime',
  });
}
