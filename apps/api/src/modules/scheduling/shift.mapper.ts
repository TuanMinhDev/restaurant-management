import type { MyShift, ShiftInfo, StaffRequirement } from '@restaurant/shared';
import type { Prisma } from '../../generated/prisma/client';

export const requirementInclude = {
  requirements: { include: { position: { select: { name: true } } }, orderBy: { positionId: 'asc' } },
} as const satisfies Prisma.ShiftInclude;

export const assignmentInclude = {
  position: { select: { name: true } },
  shift: { include: { schedule: { include: { branch: { select: { id: true, name: true } } } } } },
} satisfies Prisma.ShiftAssignmentInclude;

export type AssignmentWithShift = Prisma.ShiftAssignmentGetPayload<{ include: typeof assignmentInclude }>;

export const toShiftInfo = ({ id, date, name, startTime, endTime, breakMinutes }: ShiftInfo): ShiftInfo => ({
  id,
  date,
  name,
  startTime,
  endTime,
  breakMinutes,
});

export const toRequirements = (
  requirements: { positionId: number; quantity: number; position: { name: string } }[],
): StaffRequirement[] =>
  requirements.map(({ positionId, quantity, position }) => ({ positionId, quantity, positionName: position.name }));

export const toMyShift = (assignment: AssignmentWithShift): MyShift => ({
  ...toShiftInfo(assignment.shift),
  assignmentId: assignment.id,
  branch: assignment.shift.schedule.branch,
  positionName: assignment.position.name,
  isAcknowledged: assignment.acknowledgedAt !== null,
});
