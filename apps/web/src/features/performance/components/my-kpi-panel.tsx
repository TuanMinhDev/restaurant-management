import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import type { KpiReview } from '@restaurant/shared';
import { useState } from 'react';
import { DetailField } from '@/components/ui/detail-field';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useMyKpi } from '../hooks/use-kpi';
import { kpiApi } from '../api/kpi.api';
import { KpiReplyModal } from './kpi-reply-modal';
import { KpiStatusBadge } from './kpi-badges';
import { KpiHistory } from './kpi-history';
import { KpiItemTable } from './kpi-item-table';
import { KpiSummary } from './kpi-summary';

function MyKpiCard({ review }: { review: KpiReview }) {
  const [openModal, setOpenModal] = useState<'reply' | 'appeal' | null>(null);
  const appeal = useWorkforceMutation({
    mutationFn: (reason: string) => kpiApi.appeal(review.id, reason),
    successMessage: 'Đã gửi khiếu nại',
    onSuccess: () => setOpenModal(null),
  });
  return (
    <Paper p="md">
      <Stack>
        <Group justify="space-between">
          <Text fw={700}>
            Tháng {review.month.split('-').reverse().join('/')}, {review.branch.name}
          </Text>
          <KpiStatusBadge status={review.status} />
        </Group>
        <KpiSummary review={review} />
        <KpiItemTable items={review.items} />
        <KpiHistory history={review.history} />
        <DetailField label="Nhận xét của quản lý" value={review.comment} />
        <DetailField label="Mục tiêu tháng tới" value={review.goals} />
        {review.employeeReply && <DetailField label="Phản hồi của bạn" value={review.employeeReply} />}
        <Group justify="flex-end" gap="xs">
          {review.status === 'PUBLISHED' && !review.appealStatus && (
            <Button variant="default" onClick={() => setOpenModal('appeal')}>
              Khiếu nại
            </Button>
          )}
          {!review.acknowledgedAt && <Button onClick={() => setOpenModal('reply')}>Xác nhận đã xem</Button>}
        </Group>
      </Stack>
      {openModal === 'reply' && <KpiReplyModal reviewId={review.id} onClose={() => setOpenModal(null)} />}
      {openModal === 'appeal' && (
        <ReasonModal
          title="Khiếu nại kết quả KPI"
          submitLabel="Gửi khiếu nại"
          isSubmitting={appeal.isPending}
          onSubmit={appeal.mutate}
          onClose={() => setOpenModal(null)}
        />
      )}
    </Paper>
  );
}

export function MyKpiPanel() {
  const query = useMyKpi();
  return (
    <QueryState query={query}>
      {(reviews) =>
        reviews.length ? (
          <Stack>
            {reviews.map((review) => (
              <MyKpiCard key={review.id} review={review} />
            ))}
          </Stack>
        ) : (
          <EmptyState title="Chưa có kết quả KPI nào được công bố" />
        )
      }
    </QueryState>
  );
}
