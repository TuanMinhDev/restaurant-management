import { Badge, Group, Text } from '@mantine/core';
import { type AttendanceTimes, formatMinutes } from '@restaurant/shared';
import { formatTime } from '@/lib/format-date';

export const formatClock = (value: string | null | undefined) => (value ? formatTime(value) : '--:--');

export function WorkedTime({ attendance }: { attendance: AttendanceTimes | null }) {
  if (!attendance?.checkInAt || !attendance.checkOutAt) return <Text size="sm">-</Text>;
  return <Text size="sm">{formatMinutes(attendance.workedMinutes)}</Text>;
}

interface AttendanceBadgesProps {
  attendance: AttendanceTimes | null;
  isEnded: boolean;
}

export function AttendanceBadges({ attendance, isEnded }: AttendanceBadgesProps) {
  const isMissing = isEnded && !(attendance?.checkInAt && attendance.checkOutAt);
  return (
    <Group gap={4}>
      {isMissing && <Badge color="red">Thiếu công</Badge>}
      {!attendance && !isEnded && <Badge color="gray">Chưa vào ca</Badge>}
      {attendance && attendance.lateMinutes > 0 && (
        <Badge color="turmeric">Trễ {formatMinutes(attendance.lateMinutes)}</Badge>
      )}
      {attendance && attendance.earlyMinutes > 0 && (
        <Badge color="turmeric">Về sớm {formatMinutes(attendance.earlyMinutes)}</Badge>
      )}
      {attendance?.isAdjusted && <Badge color="blue">Đã sửa</Badge>}
    </Group>
  );
}
