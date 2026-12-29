import { toStoreDateTime } from '@restaurant/shared';
import { describe, expect, it } from 'vitest';
import {
  type PlannerEmployee,
  type PlannerShift,
  planAssignments,
} from '../src/modules/scheduling/auto-assign.planner';

const DAY = '2026-12-28';

const shift = (id: number, from: string, to: string, changes: Partial<PlannerShift> = {}): PlannerShift => ({
  id,
  date: DAY,
  startsAt: toStoreDateTime(DAY, from),
  endsAt: toStoreDateTime(DAY, to),
  breakMinutes: 0,
  openings: [{ positionId: 1, quantity: 1 }],
  candidateIds: [1, 2],
  ...changes,
});

const employee = (id: number, changes: Partial<PlannerEmployee> = {}): PlannerEmployee => ({
  id,
  positionIds: [1],
  blockedDates: [],
  busy: [],
  weeklyMinutes: 0,
  ...changes,
});

describe('tự xếp ca', () => {
  it('chia đều cho người đang ít giờ hơn', () => {
    const { plan } = planAssignments(
      [shift(1, '06:00', '10:00'), shift(2, '10:00', '14:00')],
      [employee(1, { weeklyMinutes: 60 }), employee(2)],
    );
    expect(plan.map(({ userId }) => userId)).toEqual([2, 1]);
  });

  it('không xếp trùng giờ, ngày bận, sai vị trí hay quá 48 giờ', () => {
    const run = (changes: Partial<PlannerEmployee>) =>
      planAssignments([shift(1, '06:00', '10:00', { candidateIds: [1] })], [employee(1, changes)]);
    const busy = [{ startsAt: toStoreDateTime(DAY, '09:00'), endsAt: toStoreDateTime(DAY, '12:00') }];
    for (const changes of [{ busy }, { blockedDates: [DAY] }, { positionIds: [2] }, { weeklyMinutes: 45 * 60 }]) {
      expect(run(changes)).toEqual({ plan: [], missing: 1 });
    }
    expect(run({ weeklyMinutes: 44 * 60 }).plan).toHaveLength(1);
  });

  it('ưu tiên vị trí hiếm người trước', () => {
    const { plan, missing } = planAssignments(
      [
        shift(1, '06:00', '10:00', {
          openings: [
            { positionId: 1, quantity: 1 },
            { positionId: 2, quantity: 1 },
          ],
        }),
      ],
      [employee(1, { positionIds: [1, 2] }), employee(2, { weeklyMinutes: 600 })],
    );
    expect(missing).toBe(0);
    expect(plan).toEqual(
      expect.arrayContaining([
        { shiftId: 1, userId: 1, positionId: 2 },
        { shiftId: 1, userId: 2, positionId: 1 },
      ]),
    );
  });
});
