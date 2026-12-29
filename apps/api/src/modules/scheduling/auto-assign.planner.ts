import { WEEKLY_HOURS_WARNING, diffMinutes } from '@restaurant/shared';

interface TimeRange {
  startsAt: Date;
  endsAt: Date;
}

export interface PlannerShift extends TimeRange {
  id: number;
  date: string;
  breakMinutes: number;
  openings: { positionId: number; quantity: number }[];
  candidateIds: number[];
}

export interface PlannerEmployee {
  id: number;
  positionIds: number[];
  blockedDates: string[];
  busy: TimeRange[];
  weeklyMinutes: number;
}

export interface PlannedAssignment {
  shiftId: number;
  userId: number;
  positionId: number;
}

const MAX_WEEKLY_MINUTES = WEEKLY_HOURS_WARNING * 60;

const overlaps = (a: TimeRange, b: TimeRange) => a.startsAt < b.endsAt && a.endsAt > b.startsAt;

export function planAssignments(shifts: PlannerShift[], employees: PlannerEmployee[]) {
  const states = new Map(employees.map((employee) => [employee.id, { ...employee, busy: [...employee.busy] }]));
  const plan: PlannedAssignment[] = [];
  let missing = 0;

  for (const shift of shifts) {
    const minutes = diffMinutes(shift.startsAt, shift.endsAt) - shift.breakMinutes;
    const canTake = (id: number, positionId: number) => {
      const state = states.get(id);
      return (
        state !== undefined &&
        state.positionIds.includes(positionId) &&
        !state.blockedDates.includes(shift.date) &&
        !state.busy.some((range) => overlaps(range, shift)) &&
        state.weeklyMinutes + minutes <= MAX_WEEKLY_MINUTES
      );
    };
    const openings = shift.openings
      .map((opening) => ({
        ...opening,
        supply: shift.candidateIds.filter((id) => canTake(id, opening.positionId)).length,
      }))
      .sort((a, b) => a.supply - b.supply);

    for (const { positionId, quantity } of openings) {
      const picked = shift.candidateIds
        .flatMap((id) => (canTake(id, positionId) ? [states.get(id)!] : []))
        .sort((a, b) => a.weeklyMinutes - b.weeklyMinutes)
        .slice(0, quantity);
      for (const state of picked) {
        state.busy.push(shift);
        state.weeklyMinutes += minutes;
        plan.push({ shiftId: shift.id, userId: state.id, positionId });
      }
      missing += quantity - picked.length;
    }
  }
  return { plan, missing };
}
