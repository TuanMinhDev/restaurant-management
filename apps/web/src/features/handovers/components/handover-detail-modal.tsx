import { Button, Divider, Group, Modal, Stack, Text } from '@mantine/core';
import { type Handover, type HandoverResponseInput, PERMISSIONS } from '@restaurant/shared';
import { useState } from 'react';
import { DetailField } from '@/components/ui/detail-field';
import { ReasonModal } from '@/components/ui/reason-modal';
import { SummaryRow } from '@/components/ui/summary-row';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { HandoverStatusBadge } from '@/features/workforce/components/status-badges';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatDateTime } from '@/lib/format-date';
import { handoverApi } from '../api/handover.api';

interface HandoverDetailModalProps {
  handover: Handover;
  onClose: () => void;
}

export function HandoverDetailModal({ handover, onClose }: HandoverDetailModalProps) {
  const { data: user } = useCurrentUser();
  const { can } = usePermissions();
  const [isDisputing, setIsDisputing] = useState(false);
  const respond = useWorkforceMutation({
    mutationFn: (input: HandoverResponseInput) => handoverApi.respond(handover.id, input),
    successMessage: 'Đã phản hồi biên bản',
    onSuccess: onClose,
  });
  const review = useWorkforceMutation({
    mutationFn: () => handoverApi.review(handover.id, null),
    successMessage: 'Đã xác nhận biên bản',
    onSuccess: onClose,
  });
  const isInvolved = user?.id === handover.fromUser.id || user?.id === handover.toUser.id;
  const canRespond = handover.status === 'PENDING' && user?.id === handover.toUser.id;
  const canReview =
    handover.status !== 'PENDING' &&
    !handover.reviewedAt &&
    can(PERMISSIONS.HANDOVER_VIEW) &&
    (!isInvolved || Boolean(user?.hasAllBranches));

  return (
    <Modal opened onClose={onClose} title={`Bàn giao ${handover.shiftName}`}>
      <Stack>
        <Group justify="space-between">
          <Text size="sm">
            {handover.fromUser.name} giao cho {handover.toUser.name}
          </Text>
          <HandoverStatusBadge status={handover.status} />
        </Group>
        <Text size="xs" c="dimmed">
          {handover.branch.name}, {formatDateTime(handover.createdAt)}
        </Text>
        <Stack gap={4}>
          <SummaryRow label="Tiền đầu ca" amount={handover.openingCash} />
          <SummaryRow label="Tiền cuối ca" amount={handover.closingCash} />
          <SummaryRow label="Chênh lệch" amount={handover.closingCash - handover.openingCash} isTotal />
        </Stack>
        <Divider />
        <DetailField label="Đơn chưa xong lúc bàn giao" value={handover.openOrderCodes.join(', ')} />
        <DetailField label="Hàng hóa, nguyên liệu" value={handover.inventoryNote} />
        <DetailField label="Thiết bị" value={handover.equipmentNote} />
        <DetailField label="Sự cố, việc cần làm tiếp" value={handover.issueNote} />
        {handover.responseNote && <DetailField label="Phản hồi của người nhận" value={handover.responseNote} />}
        {handover.reviewedAt && (
          <DetailField
            label="Quản lý xác nhận"
            value={`${handover.reviewedBy ?? ''}, ${formatDateTime(handover.reviewedAt)}`}
          />
        )}
        {canRespond && (
          <Group justify="flex-end">
            <Button variant="default" disabled={respond.isPending} onClick={() => setIsDisputing(true)}>
              Chưa khớp
            </Button>
            <Button loading={respond.isPending} onClick={() => respond.mutate({ isAccepted: true, note: null })}>
              Nhận ca
            </Button>
          </Group>
        )}
        {canReview && (
          <Group justify="flex-end">
            <Button loading={review.isPending} onClick={() => review.mutate()}>
              Quản lý xác nhận
            </Button>
          </Group>
        )}
      </Stack>
      {isDisputing && (
        <ReasonModal
          title="Biên bản chưa khớp"
          submitLabel="Gửi phản hồi"
          isSubmitting={respond.isPending}
          onSubmit={(note) => respond.mutate({ isAccepted: false, note })}
          onClose={() => setIsDisputing(false)}
        />
      )}
    </Modal>
  );
}
