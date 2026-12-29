import { Alert, SimpleGrid, Stack, Text } from '@mantine/core';
import { type KpiReview, formatCurrency } from '@restaurant/shared';
import { DetailField } from '@/components/ui/detail-field';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';
import { KpiScore } from './kpi-badges';

export function KpiSummary({ review }: { review: KpiReview }) {
  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <DetailField label="Kết quả" value={<KpiScore score={review.score} grade={review.grade} />} />
        <DetailField label="Tháng trước" value={review.previousScore ?? 'Chưa có'} />
        <DetailField label="Thưởng KPI dự kiến" value={formatCurrency(review.bonus)} />
        <DetailField label="Người chấm" value={review.reviewedBy} />
      </SimpleGrid>
      {review.appealReason && (
        <Alert color="turmeric" title="Khiếu nại của nhân viên">
          <Text size="sm">{review.appealReason}</Text>
          {review.appealResponse && <Text size="sm">Trả lời: {review.appealResponse}</Text>}
          {review.appealStatus && <ReviewStatusBadge status={review.appealStatus} />}
        </Alert>
      )}
    </Stack>
  );
}
