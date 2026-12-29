import { Group, Paper, Progress, Rating, Stack, Text } from '@mantine/core';
import type { ReviewSummary } from '@restaurant/shared';

export function ReviewSummaryCard({ summary }: { summary: ReviewSummary }) {
  const { average, count, distribution } = summary;
  if (average === null) return null;
  return (
    <Paper p="md" mb="md">
      <Group gap="xl" align="center">
        <Stack gap={4} align="center">
          <Text fz={36} fw={800} lh={1}>
            {average.toFixed(1).replace('.', ',')}
          </Text>
          <Rating value={average} fractions={2} readOnly />
          <Text size="sm" c="dimmed">
            {count} đánh giá
          </Text>
        </Stack>
        <Stack gap={6} flex={1} miw={220}>
          {distribution.map(({ rating, count: ratingCount }) => (
            <Group key={rating} gap="sm" wrap="nowrap">
              <Text size="sm" w={40}>
                {rating} sao
              </Text>
              <Progress value={(ratingCount / count) * 100} flex={1} aria-label={`${rating} sao: ${ratingCount}`} />
              <Text size="sm" w={28} ta="right">
                {ratingCount}
              </Text>
            </Group>
          ))}
        </Stack>
      </Group>
    </Paper>
  );
}
