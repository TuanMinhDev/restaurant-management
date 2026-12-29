import type { AttendanceSummary, attendanceSummaryQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';

type SummaryGroup = Exclude<keyof AttendanceSummary, 'onLeave'>;

interface ShiftProgress {
  shift: { startsAt: Date; endsAt: Date };
  attendance: { checkInAt: Date | null; checkOutAt: Date | null } | null;
}

function getGroup({ shift, attendance }: ShiftProgress, now: Date): SummaryGroup {
  if (attendance?.checkOutAt) return 'finished';
  if (attendance?.checkInAt) return shift.endsAt > now ? 'working' : 'finished';
  return shift.startsAt > now ? 'upcoming' : 'absent';
}

export async function getAttendanceSummary(
  auth: AuthContext,
  { branchId, date }: z.output<typeof attendanceSummaryQuerySchema>,
): Promise<AttendanceSummary> {
  assertBranchAccess(auth, branchId);
  const [assignments, onLeave] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { shift: { date, schedule: { branchId, status: 'PUBLISHED' } } },
      include: {
        attendance: true,
        shift: { select: { startsAt: true, endsAt: true } },
        user: { select: { id: true, fullName: true } },
      },
      orderBy: { shift: { startsAt: 'asc' } },
    }),
    prisma.user.findMany({
      where: {
        branches: { some: { branchId } },
        leaveRequests: { some: { status: 'APPROVED', startDate: { lte: date }, endDate: { gte: date } } },
      },
      select: { id: true, fullName: true },
      orderBy: { fullName: 'asc' },
    }),
  ]);
  const now = new Date();
  const summary: AttendanceSummary = {
    working: [],
    absent: [],
    upcoming: [],
    finished: [],
    onLeave: onLeave.map(({ id, fullName }) => ({ id, name: fullName })),
  };
  for (const { user, ...progress } of assignments) {
    summary[getGroup(progress, now)].push({ id: user.id, name: user.fullName });
  }
  return summary;
}
