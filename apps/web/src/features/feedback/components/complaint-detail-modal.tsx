import { Divider, Group, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import { COMPLAINT_KIND_LABELS, type Complaint } from '@restaurant/shared';
import { DetailField } from '@/components/ui/detail-field';
import { AssigneeSelect } from '@/features/employees/components/assignee-select';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatDateTime } from '@/lib/format-date';
import { feedbackApi } from '../api/feedback.api';
import { ComplaintResolveForm } from './complaint-resolve-form';
import { ComplaintStatusBadge } from './complaint-status-badge';

export function ComplaintDetailModal({ complaint, onClose }: { complaint: Complaint; onClose: () => void }) {
  const isOpen = complaint.status === 'OPEN' || complaint.status === 'PROCESSING';
  const assign = useServiceMutation({
    mutationFn: (assigneeId: number) => feedbackApi.assignComplaint(complaint.id, assigneeId),
    successMessage: 'Đã giao người xử lý',
    onSuccess: onClose,
  });
  return (
    <Modal opened onClose={onClose} title={`Khiếu nại của ${complaint.customerName}`} size="lg">
      <Stack>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            {formatDateTime(complaint.createdAt)}, {complaint.createdBy} ghi
          </Text>
          <ComplaintStatusBadge status={complaint.status} />
        </Group>
        <Text>{complaint.description}</Text>
        <SimpleGrid cols={{ base: 2, xs: 3 }}>
          <DetailField label="Về việc" value={COMPLAINT_KIND_LABELS[complaint.kind]} />
          <DetailField label="Chi nhánh" value={complaint.branch.name} />
          <DetailField label="Đơn" value={complaint.orderCode} />
          <DetailField label="Số điện thoại" value={complaint.customerPhone} />
          {!isOpen && <DetailField label="Người xử lý" value={complaint.assignee?.name} />}
          {complaint.voucherCode && <DetailField label="Mã bồi thường" value={complaint.voucherCode} />}
        </SimpleGrid>
        {complaint.resolution && <DetailField label="Cách giải quyết" value={complaint.resolution} />}
        {isOpen && (
          <>
            <AssigneeSelect
              label="Người xử lý"
              branchId={complaint.branch.id}
              value={complaint.assignee ? String(complaint.assignee.id) : null}
              allowDeselect={false}
              disabled={assign.isPending}
              onChange={(value) => value && assign.mutate(Number(value))}
            />
            <Divider />
            <ComplaintResolveForm complaint={complaint} onResolved={onClose} />
          </>
        )}
      </Stack>
    </Modal>
  );
}
