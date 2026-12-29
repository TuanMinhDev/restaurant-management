import { diffMinutes } from './calendar';

interface AttendanceInput {
  startsAt: Date;
  endsAt: Date;
  breakMinutes: number;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  lateGraceMinutes: number;
}

export function calculateAttendance({
  startsAt,
  endsAt,
  breakMinutes,
  checkInAt,
  checkOutAt,
  lateGraceMinutes,
}: AttendanceInput) {
  const late = checkInAt ? Math.max(0, diffMinutes(startsAt, checkInAt)) : 0;
  const early = checkOutAt ? Math.max(0, diffMinutes(checkOutAt, endsAt)) : 0;
  const lateMinutes = late > lateGraceMinutes ? late : 0;
  const earlyMinutes = early > lateGraceMinutes ? early : 0;
  if (!checkInAt || !checkOutAt) return { workedMinutes: 0, lateMinutes, earlyMinutes };

  const start = lateMinutes ? checkInAt : startsAt;
  const end = earlyMinutes ? checkOutAt : endsAt;
  return { workedMinutes: Math.max(0, diffMinutes(start, end) - breakMinutes), lateMinutes, earlyMinutes };
}
