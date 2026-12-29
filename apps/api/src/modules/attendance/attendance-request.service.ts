import {
  ATTENDANCE_REQUEST_LABELS,
  type AttendanceRequest,
  PERMISSIONS,
  type attendanceRequestSchema,
  getShiftMoment,
  type requestQuerySchema,
  type reviewSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest, conflict, notFound } from '../../lib/app-error';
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
import { notify } from '../notifications/notification.service';
import { assignmentInclude, toMyShift } from '../scheduling/shift.mapper';
import { assertMonthOpen } from '../timesheets/timesheet.guard';
import { type AttendanceAssignment, lockAssignment, saveAttendance, toAttendanceTimes } from './attendance.repository';
import { assertActionAllowed } from './attendance.service';

type RequestInput = z.output<typeof attendanceRequestSchema>;

const requestInclude = {
  user: { select: { id: true, fullName: true } },
  assignment: { include: assignmentInclude },
} satisfies Prisma.AttendanceRequestInclude;

const toRequest = (
  request: Prisma.AttendanceRequestGetPayload<{ include: typeof requestInclude }>,
): AttendanceRequest => ({
  id: request.id,
  employee: { id: request.user.id, name: request.user.fullName },
  shift: toMyShift(request.assignment),
  kind: request.kind,
  checkInAt: request.checkInAt?.toISOString() ?? null,
  checkOutAt: request.checkOutAt?.toISOString() ?? null,
  ipAddress: request.ipAddress,
  reason: request.reason,
  status: request.status,
  reviewNote: request.reviewNote,
  createdAt: request.createdAt.toISOString(),
});

export async function listAttendanceRequests(auth: AuthContext, query: z.output<typeof requestQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.ATTENDANCE_MANAGE);
  const where: Prisma.AttendanceRequestWhereInput = {
    ...(query.scope === 'mine'
      ? { userId: auth.userId }
      : { assignment: { shift: { schedule: { branchId: getBranchFilter(auth, query.branchId) } } } }),
    ...(query.isPending && { status: 'PENDING' }),
  };
  const [requests, total] = await Promise.all([
    prisma.attendanceRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { id: 'desc' },
      ...toPageArgs(query),
    }),
    prisma.attendanceRequest.count({ where }),
  ]);
  return toPaginated(requests.map(toRequest), total, query);
}

function getCorrectionTimes(
  { shift, attendance }: AttendanceAssignment,
  input: Extract<RequestInput, { kind: 'CORRECTION' }>,
) {
  const now = new Date();
  if (shift.startsAt > now) throw badRequest('Ca chưa bắt đầu, chưa thể sửa công');
  const checkInAt = input.checkInTime ? getShiftMoment(shift, input.checkInTime) : null;
  const checkOutAt = input.checkOutTime ? getShiftMoment(shift, input.checkOutTime) : null;
  if ([checkInAt, checkOutAt].some((time) => time && time > now)) throw badRequest('Giờ công không thể ở tương lai');
  const start = checkInAt ?? attendance?.checkInAt;
  const end = checkOutAt ?? attendance?.checkOutAt;
  if (start && end && end <= start) throw badRequest('Giờ ra phải sau giờ vào');
  return { checkInAt, checkOutAt };
}

async function getRequestedTimes(assignment: AttendanceAssignment, input: RequestInput) {
  if (input.kind === 'CORRECTION') return getCorrectionTimes(assignment, input);
  await assertActionAllowed(assignment, input.kind);
  return input.kind === 'CHECK_IN'
    ? { checkInAt: new Date(), checkOutAt: null }
    : { checkInAt: null, checkOutAt: new Date() };
}

export async function createAttendanceRequest(auth: AuthContext, input: RequestInput) {
  const { id, branchId } = await prisma.$transaction(async (tx) => {
    const assignment = await lockAssignment(tx, input.assignmentId);
    if (assignment.userId !== auth.userId) throw notFound('Không tìm thấy ca làm');
    await assertMonthOpen(tx, assignment.shift.schedule.branchId, assignment.shift.date);
    if (assignment.requests.some(({ kind }) => kind === input.kind)) {
      throw conflict('Bạn đã gửi yêu cầu này, hãy chờ quản lý duyệt');
    }
    const times = await getRequestedTimes(assignment, input);
    const request = await tx.attendanceRequest.create({
      data: {
        ...times,
        assignmentId: assignment.id,
        userId: auth.userId,
        kind: input.kind,
        reason: input.reason,
        ipAddress: auth.ipAddress,
      },
    });
    return { id: request.id, branchId: assignment.shift.schedule.branchId };
  });
  const reviewers = await findBranchUserIds(prisma, branchId, PERMISSIONS.ATTENDANCE_MANAGE);
  await notify({
    userIds: reviewers.filter((userId) => userId !== auth.userId),
    title: 'Yêu cầu chấm công chờ duyệt',
    body: `${auth.fullName}: ${ATTENDANCE_REQUEST_LABELS[input.kind]}`,
    link: '/dashboard/attendance?tab=requests',
  });
  return { id };
}

export async function cancelAttendanceRequest(auth: AuthContext, id: number) {
  const { count } = await prisma.attendanceRequest.updateMany({
    where: { id, userId: auth.userId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });
  if (count === 0) throw conflict('Yêu cầu đã được xử lý, không thể hủy');
}

export async function reviewAttendanceRequest(
  auth: AuthContext,
  id: number,
  { isApproved, note }: z.output<typeof reviewSchema>,
) {
  const request = await prisma.attendanceRequest.findUnique({ where: { id } });
  if (!request) throw notFound('Không tìm thấy yêu cầu');
  await prisma.$transaction(async (tx) => {
    const assignment = await lockAssignment(tx, request.assignmentId);
    const { branchId } = assignment.shift.schedule;
    assertBranchAccess(auth, branchId);
    assertCanReview(auth, request.userId);
    await assertMonthOpen(tx, branchId, assignment.shift.date);
    const { count } = await tx.attendanceRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: isApproved ? 'APPROVED' : 'REJECTED', reviewNote: note, reviewedById: auth.userId },
    });
    if (count === 0) throw conflict('Yêu cầu đã được xử lý');
    const { checkInAt, checkOutAt } = request;
    const after = isApproved
      ? await saveAttendance(tx, assignment, {
          ...(checkInAt && { checkInAt, checkInIp: request.ipAddress }),
          ...(checkOutAt && { checkOutAt, checkOutIp: request.ipAddress }),
          isAdjusted: true,
        })
      : assignment.attendance;
    await recordAudit(tx, auth, {
      action: isApproved ? 'attendance.approve' : 'attendance.reject',
      entity: 'attendance_request',
      entityId: id,
      before: toAttendanceTimes(assignment.attendance),
      after: { userId: request.userId, note, attendance: toAttendanceTimes(after) },
    });
  });
  await notify({
    userIds: [request.userId],
    title: isApproved ? 'Yêu cầu chấm công được duyệt' : 'Yêu cầu chấm công bị từ chối',
    body: note ?? ATTENDANCE_REQUEST_LABELS[request.kind],
    link: '/dashboard/my-work?tab=timesheet',
  });
}
