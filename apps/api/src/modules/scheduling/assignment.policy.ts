import type { DbClient } from '../../config/database';
import type { Prisma, Shift } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';
import { activeStaffWhere } from '../employees/employee.service';

interface AssignableInput {
  userId: number;
  positionId: number;
  branchId: number;
  shift: Pick<Shift, 'date' | 'startsAt' | 'endsAt'>;
  excludedAssignmentIds?: number[];
}

export const lockUser = (tx: Prisma.TransactionClient, userId: number) =>
  tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

export async function assertNoOverlap(
  db: DbClient,
  { userId, shift, excludedAssignmentIds = [] }: Omit<AssignableInput, 'positionId' | 'branchId'>,
) {
  const overlapping = await db.shiftAssignment.findFirst({
    where: {
      userId,
      id: { notIn: excludedAssignmentIds },
      shift: { startsAt: { lt: shift.endsAt }, endsAt: { gt: shift.startsAt } },
    },
    include: { shift: true, user: { select: { fullName: true } } },
  });
  if (overlapping) {
    const { name, startTime, endTime, date } = overlapping.shift;
    throw conflict(
      `${overlapping.user.fullName} đã có ca ${name} (${startTime} - ${endTime}) ngày ${date}`,
      'SHIFT_OVERLAP',
    );
  }
}

export async function assertAssignable(db: DbClient, input: AssignableInput) {
  const { userId, positionId, branchId, shift } = input;
  const user = await db.user.findFirst({
    where: { id: userId, ...activeStaffWhere(branchId) },
    select: {
      fullName: true,
      positions: { where: { positionId } },
      leaveRequests: { where: { status: 'APPROVED', startDate: { lte: shift.date }, endDate: { gte: shift.date } } },
    },
  });
  if (!user) throw conflict('Nhân viên không còn làm việc tại chi nhánh này');
  if (user.positions.length === 0) throw conflict(`${user.fullName} chưa được khai báo làm vị trí này`);
  if (user.leaveRequests.length) throw conflict(`${user.fullName} đã được duyệt nghỉ ngày này`);
  await assertNoOverlap(db, input);
}
