import { Button, Group, Modal, Stack } from '@mantine/core';
import { type KpiReview, PERMISSIONS } from '@restaurant/shared';
import { useState } from 'react';
import { DetailField } from '@/components/ui/detail-field';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { kpiApi } from '../api/kpi.api';
import { useKpiReview } from '../hooks/use-kpi';
import { KpiHistory } from './kpi-history';
import { KpiItemTable } from './kpi-item-table';
import { KpiReviewForm } from './kpi-review-form';
import { KpiSummary } from './kpi-summary';

const APPEAL_LABELS = { accept: 'Chấp nhận, chấm lại', reject: 'Giữ kết quả' };

function PublishedReview({ review, canReview }: { review: KpiReview; canReview: boolean }) {
  const [decision, setDecision] = useState<keyof typeof APPEAL_LABELS | null>(null);
  const respond = useWorkforceMutation({
    mutationFn: (response: string) => kpiApi.respondAppeal(review.id, { isAccepted: decision === 'accept', response }),
    successMessage: 'Đã trả lời khiếu nại',
    onSuccess: () => setDecision(null),
  });
  return (
    <Stack>
      <KpiItemTable items={review.items} />
      <DetailField label="Nhận xét" value={review.comment} />
      <DetailField label="Mục tiêu tháng tới" value={review.goals} />
      {review.acknowledgedAt && (
        <DetailField label="Phản hồi của nhân viên" value={review.employeeReply ?? 'Đã xem, không có ý kiến'} />
      )}
      {canReview && review.status === 'PUBLISHED' && review.appealStatus === 'PENDING' && (
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={() => setDecision('reject')}>
            {APPEAL_LABELS.reject}
          </Button>
          <Button onClick={() => setDecision('accept')}>{APPEAL_LABELS.accept}</Button>
        </Group>
      )}
      {decision && (
        <ReasonModal
          title={APPEAL_LABELS[decision]}
          submitLabel="Gửi trả lời"
          isSubmitting={respond.isPending}
          onSubmit={respond.mutate}
          onClose={() => setDecision(null)}
        />
      )}
    </Stack>
  );
}

export function KpiReviewModal({ reviewId, title, onClose }: { reviewId: number; title: string; onClose: () => void }) {
  const query = useKpiReview(reviewId);
  const canReview = useCanReview(PERMISSIONS.KPI_REVIEW);
  return (
    <Modal opened onClose={onClose} title={title} size="xl">
      <QueryState query={query}>
        {(review) => (
          <Stack>
            <KpiSummary review={review} />
            <KpiHistory history={review.history} />
            {review.status === 'DRAFT' && canReview(review.employee.id) ? (
              <KpiReviewForm review={review} onPublished={onClose} />
            ) : (
              <PublishedReview review={review} canReview={canReview(review.employee.id)} />
            )}
          </Stack>
        )}
      </QueryState>
    </Modal>
  );
}
