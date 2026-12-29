import { Badge, Button, Group, Rating, SegmentedControl } from '@mantine/core';
import type { OrderReview } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { feedbackApi } from '../api/feedback.api';
import { useReviewSummary, useReviews } from '../hooks/use-feedback';
import { ReviewReplyModal } from './review-reply-modal';
import { ReviewSummaryCard } from './review-summary-card';

const LOW_RATING = 3;

export function ReviewPanel({ branchId }: { branchId?: number }) {
  const { params, filters, updateFilters, setPage } = useListParams<{ maxRating?: number }>({});
  const query = useReviews({ ...params, branchId });
  const { data: summary } = useReviewSummary(branchId);
  const [replying, setReplying] = useState<OrderReview | null>(null);
  const setVisibility = useServiceMutation({
    mutationFn: ({ id, isHidden }: { id: number; isHidden: boolean }) => feedbackApi.setReviewVisibility(id, isHidden),
    successMessage: 'Đã cập nhật đánh giá',
  });
  const columns: Column<OrderReview>[] = [
    {
      header: 'Khách',
      render: ({ customerName, createdAt, orderCode }) => (
        <TwoLineText title={customerName} description={`${formatDateTime(createdAt)}, ${orderCode}`} />
      ),
    },
    { header: 'Chi nhánh', render: ({ branch }) => branch.name },
    {
      header: 'Đánh giá',
      render: ({ rating, comment, isHidden }) => (
        <TwoLineText
          title={
            <Group gap="xs">
              <Rating value={rating} readOnly size="sm" />
              {isHidden && <Badge color="gray">Đã ẩn</Badge>}
            </Group>
          }
          description={comment}
        />
      ),
    },
    {
      header: 'Trả lời',
      render: ({ reply, repliedBy }) =>
        reply ? <TwoLineText title={repliedBy} description={reply} /> : 'Chưa trả lời',
    },
    {
      header: '',
      align: 'right',
      render: (review) => (
        <Group gap="xs" justify="flex-end" wrap="nowrap">
          <Button
            size="xs"
            variant="subtle"
            onClick={() => setVisibility.mutate({ id: review.id, isHidden: !review.isHidden })}
          >
            {review.isHidden ? 'Hiện lại' : 'Ẩn'}
          </Button>
          <Button size="xs" variant="light" onClick={() => setReplying(review)}>
            {review.reply ? 'Sửa trả lời' : 'Trả lời'}
          </Button>
        </Group>
      ),
    },
  ];
  return (
    <>
      {summary && <ReviewSummaryCard summary={summary} />}
      <Group mb="md">
        <SegmentedControl
          aria-label="Lọc đánh giá"
          data={[
            { value: 'all', label: 'Tất cả' },
            { value: 'low', label: `Từ ${LOW_RATING} sao trở xuống` },
          ]}
          value={filters.maxRating ? 'low' : 'all'}
          onChange={(value) => updateFilters({ maxRating: value === 'low' ? LOW_RATING : undefined })}
        />
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đánh giá"
        minWidth={940}
        onPageChange={setPage}
      />
      {replying && <ReviewReplyModal review={replying} onClose={() => setReplying(null)} />}
    </>
  );
}
