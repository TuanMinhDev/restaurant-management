import type { MyWeek, ScheduleBoard } from '@restaurant/shared';
import { vi } from 'vitest';
import { prisma } from '../../src/config/database';
import type { Agent } from './client';

export const WEEK = '2026-12-28';
export const MONDAY = WEEK;
export const TUESDAY = '2026-12-29';

export const setStoreTime = (date: string, time: string) => vi.setSystemTime(new Date(`${date}T${time}:00+07:00`));

export async function getPositionIds() {
  const positions = await prisma.position.findMany();
  return Object.fromEntries(positions.map(({ id, name }) => [name, id])) as Record<string, number>;
}

export const getUserId = async (phone: string) => (await prisma.user.findUniqueOrThrow({ where: { phone } })).id;

export async function getBoard(manager: Agent, branchId: number, weekStart = WEEK): Promise<ScheduleBoard> {
  return (await manager.get(`/api/scheduling/schedules?branchId=${branchId}&weekStart=${weekStart}`).expect(200)).body;
}

export async function getWeek(agent: Agent, weekStart = WEEK): Promise<MyWeek> {
  return (await agent.get(`/api/my-work/week?weekStart=${weekStart}`).expect(200)).body;
}

export async function createSchedule(manager: Agent, branchId: number, weekStart = WEEK, source = 'TEMPLATE') {
  const { body } = await manager
    .post('/api/scheduling/schedules')
    .send({ branchId, weekStart, source, registrationDeadline: '2026-12-27T10:00:00.000Z' })
    .expect(201);
  return body.id as number;
}

export const assign = (manager: Agent, shiftId: number, userId: number, positionId: number) =>
  manager.post(`/api/scheduling/shifts/${shiftId}/assignments`).send({ userId, positionId });

export function findShift(board: ScheduleBoard, date: string, name: string) {
  const shift = board.shifts.find((item) => item.date === date && item.name === name);
  if (!shift) throw new Error(`Không có ${name} ngày ${date}`);
  return shift;
}

export async function addWorkedShift(manager: Agent, branchId: number, date: string, phone: string, position: string) {
  const [userId, positions, board] = await Promise.all([
    getUserId(phone),
    getPositionIds(),
    getBoard(manager, branchId),
  ]);
  const shiftId = findShift(board, date, 'Ca sáng').id;
  await assign(manager, shiftId, userId, positions[position]!).expect(204);
  const assignment = await prisma.shiftAssignment.findFirstOrThrow({
    where: { shiftId, userId },
    include: { shift: true },
  });
  return { assignmentId: assignment.id, startsAt: assignment.shift.startsAt, endsAt: assignment.shift.endsAt };
}

export const recordAttendance = (
  { assignmentId, startsAt, endsAt }: Awaited<ReturnType<typeof addWorkedShift>>,
  overtimeMinutes = 0,
) =>
  prisma.attendanceRecord.create({
    data: {
      assignmentId,
      checkInAt: startsAt,
      checkOutAt: new Date(endsAt.getTime() + overtimeMinutes * 60_000),
      workedMinutes: 450,
    },
  });
