import { Paper, SimpleGrid, Text } from '@mantine/core';
import type { AttendanceSummary, AttendanceSummaryQuery } from '@restaurant/shared';
import { useAttendanceSummary } from '../hooks/use-attendance';

const GROUPS: { key: keyof AttendanceSummary; label: string; color?: string }[] = [
  { key: 'working', label: 'Đang trong ca', color: 'leaf.7' },
  { key: 'absent', label: 'Chưa vào ca', color: 'red.7' },
  { key: 'upcoming', label: 'Sắp tới ca' },
  { key: 'finished', label: 'Đã xong ca' },
  { key: 'onLeave', label: 'Nghỉ phép' },
];

export function AttendanceSummaryCards(query: AttendanceSummaryQuery) {
  const { data } = useAttendanceSummary(query);
  if (!data) return null;
  return (
    <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} mb="md">
      {GROUPS.map(({ key, label, color }) => (
        <Paper key={key} p="md">
          <Text size="xs" c="dimmed">
            {label}
          </Text>
          <Text fz={24} fw={700} c={data[key].length ? color : undefined}>
            {data[key].length}
          </Text>
          <Text size="xs" lineClamp={2}>
            {data[key].map(({ name }) => name).join(', ')}
          </Text>
        </Paper>
      ))}
    </SimpleGrid>
  );
}
