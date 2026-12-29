import { Button, Group } from '@mantine/core';
import type { ReviewInput } from '@restaurant/shared';
import { useState } from 'react';
import { ReasonModal } from './reason-modal';

interface ReviewActionsProps {
  rejectLabel?: string;
  isSubmitting: boolean;
  onReview: (review: ReviewInput) => void;
}

export function ReviewActions({ rejectLabel = 'Từ chối', isSubmitting, onReview }: ReviewActionsProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  return (
    <>
      <Group gap="xs" justify="flex-end" wrap="nowrap">
        <Button size="xs" variant="default" disabled={isSubmitting} onClick={() => setIsRejecting(true)}>
          {rejectLabel}
        </Button>
        <Button size="xs" loading={isSubmitting} onClick={() => onReview({ isApproved: true, note: null })}>
          Duyệt
        </Button>
      </Group>
      {isRejecting && (
        <ReasonModal
          title={rejectLabel}
          submitLabel={rejectLabel}
          isSubmitting={isSubmitting}
          onSubmit={(note) => {
            setIsRejecting(false);
            onReview({ isApproved: false, note });
          }}
          onClose={() => setIsRejecting(false)}
        />
      )}
    </>
  );
}
