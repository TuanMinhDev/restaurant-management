import type { DbClient } from '../../config/database';
import { conflict } from '../../lib/app-error';
import { assertAssignable } from '../scheduling/assignment.policy';
import type { AssignmentWithShift } from '../scheduling/shift.mapper';

interface SwapParties {
  requesterId: number;
  coworkerId: number;
  source: AssignmentWithShift | null;
  target: AssignmentWithShift | null;
}

function assertExchangeable(assignment: AssignmentWithShift, ownerId: number) {
  const { shift, userId } = assignment;
  if (userId !== ownerId) throw conflict('Ca đã được đổi cho người khác', 'SWAP_CHANGED');
  if (shift.schedule.status !== 'PUBLISHED') throw conflict('Lịch của ca này chưa được công bố');
  if (shift.startsAt <= new Date()) throw conflict('Ca đã bắt đầu, không thể đổi');
}

export async function assertSwappable(db: DbClient, { requesterId, coworkerId, source, target }: SwapParties) {
  if (!source) throw conflict('Ca cần đổi không còn tồn tại', 'SWAP_CHANGED');
  assertExchangeable(source, requesterId);
  const { branchId } = source.shift.schedule;
  const excludedAssignmentIds = [source.id, ...(target ? [target.id] : [])];
  if (target) {
    assertExchangeable(target, coworkerId);
    if (target.shift.schedule.branchId !== branchId || target.shiftId === source.shiftId) {
      throw conflict('Hãy chọn một ca khác trong cùng chi nhánh');
    }
    await assertAssignable(db, {
      userId: requesterId,
      positionId: target.positionId,
      branchId,
      shift: target.shift,
      excludedAssignmentIds,
    });
  }
  await assertAssignable(db, {
    userId: coworkerId,
    positionId: source.positionId,
    branchId,
    shift: source.shift,
    excludedAssignmentIds,
  });
}
