import { Button, Group, Modal, SimpleGrid, Stack, TextInput } from '@mantine/core';
import { type CashSessionDetail, PERMISSIONS, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { DetailField } from '@/components/ui/detail-field';
import { QueryState } from '@/components/ui/query-state';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatDateTime } from '@/lib/format-date';
import { cashierApi } from '../api/cashier.api';
import { useCashSession } from '../hooks/use-cashier';
import { CashDifference, CashSessionStatusBadge } from './cash-badges';
import { CashMovementList } from './cash-movement-list';
import { CashTotals } from './cash-totals';

function SessionReview({ session, onClose }: { session: CashSessionDetail; onClose: () => void }) {
  const [note, setNote] = useState('');
  const review = useServiceMutation({
    mutationFn: () => cashierApi.review(session.id, note),
    successMessage: 'Đã duyệt ca tiền',
    onSuccess: onClose,
  });
  return (
    <Group align="flex-end">
      <TextInput flex={1} label="Ghi chú duyệt" value={note} onChange={(event) => setNote(event.currentTarget.value)} />
      <Button loading={review.isPending} onClick={() => review.mutate()}>
        Duyệt ca
      </Button>
    </Group>
  );
}

export function SessionDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const query = useCashSession(id);
  const canReview = useCanReview(PERMISSIONS.CASH_MANAGE);
  return (
    <Modal opened onClose={onClose} title="Chi tiết ca tiền" size="lg">
      <QueryState query={query}>
        {(session) => (
          <Stack>
            <SimpleGrid cols={{ base: 2, sm: 3 }}>
              <DetailField label="Người thu" value={session.cashier.name} />
              <DetailField label="Trạng thái" value={<CashSessionStatusBadge status={session.status} />} />
              <DetailField label="Mở ca" value={formatDateTime(session.openedAt)} />
              <DetailField label="Chốt ca" value={session.closedAt && formatDateTime(session.closedAt)} />
              <DetailField
                label="Tiền đếm được"
                value={session.countedCash !== null && formatCurrency(session.countedCash)}
              />
              <DetailField label="Chênh lệch" value={<CashDifference amount={session.difference} />} />
              <DetailField label="Ghi chú" value={session.note} />
              <DetailField label="Người duyệt" value={session.reviewedBy} />
              <DetailField label="Ghi chú duyệt" value={session.reviewNote} />
            </SimpleGrid>
            <CashTotals session={session} />
            <CashMovementList movements={session.movements} />
            {session.status === 'CLOSED' && canReview(session.cashier.id) && (
              <SessionReview session={session} onClose={onClose} />
            )}
          </Stack>
        )}
      </QueryState>
    </Modal>
  );
}
