import { Group, Progress, Stack, Text } from '@mantine/core';
import type { KpiReview } from '@restaurant/shared';

export function KpiHistory({ history }: Pick<KpiReview, 'history'>) {
  if (history.length === 0) return null;
  return (
    <Stack gap={6}>
      <Text size="xs" c="dimmed">
        Điểm các tháng trước
      </Text>
      {history.map(({ month, score }) => (
        <Group key={month} gap="sm" wrap="nowrap">
          <Text size="sm" w={70}>
            {month.split('-').reverse().join('/')}
          </Text>
          <Progress value={score} flex={1} size="sm" aria-label={`Điểm tháng ${month}`} />
          <Text size="sm" fw={600} w={48} ta="right">
            {score}
          </Text>
        </Group>
      ))}
    </Stack>
  );
}
