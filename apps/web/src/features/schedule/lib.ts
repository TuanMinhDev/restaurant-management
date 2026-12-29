import type { BoardEmployee, BoardShift, ShiftTemplate } from '@restaurant/shared';
import { WEEKLY_HOURS_WARNING, diffMinutes, getShiftRange } from '@restaurant/shared';

export type RequirementValue = { positionId: string; quantity: number };

export type ShiftFormValues = {
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  requirements: RequirementValue[];
};

type ShiftSource = Pick<ShiftTemplate, 'name' | 'startTime' | 'endTime' | 'breakMinutes' | 'requirements'>;

export const toShiftFormValues = (shift: ShiftSource | null): ShiftFormValues => ({
  name: shift?.name ?? '',
  startTime: shift?.startTime ?? '08:00',
  endTime: shift?.endTime ?? '16:00',
  breakMinutes: shift?.breakMinutes ?? 30,
  requirements:
    shift?.requirements.map(({ positionId, quantity }) => ({ positionId: String(positionId), quantity })) ?? [],
});

export const toShiftInput = <T extends ShiftFormValues>(values: T) => ({
  ...values,
  requirements: values.requirements.map(({ positionId, quantity }) => ({
    positionId: Number(positionId),
    quantity: Number(quantity),
  })),
});

export const countAssigned = ({ assignments }: BoardShift, positionId: number) =>
  assignments.filter((assignment) => assignment.positionId === positionId).length;

export const isShort = (shift: BoardShift) =>
  shift.requirements.some(({ positionId, quantity }) => countAssigned(shift, positionId) < quantity);

export function getEmployeeWarnings(employee: BoardEmployee, shift: BoardShift) {
  const { startsAt, endsAt } = getShiftRange(shift.date, shift.startTime, shift.endTime);
  const nextMinutes = employee.weeklyMinutes + diffMinutes(startsAt, endsAt) - shift.breakMinutes;
  return [
    employee.leaveDates.includes(shift.date) && 'đã duyệt nghỉ',
    employee.unavailableDates.includes(shift.date) && 'báo bận',
    nextMinutes > WEEKLY_HOURS_WARNING * 60 && `vượt ${WEEKLY_HOURS_WARNING} giờ một tuần`,
  ].filter((warning): warning is string => Boolean(warning));
}
