import { Badge, Group, Text } from '@mantine/core';
import { KPI_GRADE_RULES, KPI_REVIEW_STATUS_LABELS, type KpiGrade, type KpiReviewStatus } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

const GRADE_COLORS: Record<KpiGrade, string> = { A: 'leaf', B: 'blue', C: 'turmeric', D: 'red' };

export const KpiStatusBadge = createStatusBadge<KpiReviewStatus>(KPI_REVIEW_STATUS_LABELS, {
  DRAFT: 'gray',
  PUBLISHED: 'turmeric',
  LOCKED: 'leaf',
});

export function KpiScore({ score, grade }: { score: number | null; grade: KpiGrade | null }) {
  if (score === null || !grade) return <Text size="sm">Chưa có điểm</Text>;
  return (
    <Group gap="xs" wrap="nowrap">
      <Text fw={700}>{score}</Text>
      <Badge color={GRADE_COLORS[grade]}>{`${grade}, ${KPI_GRADE_RULES[grade].label}`}</Badge>
    </Group>
  );
}
