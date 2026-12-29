import { Button, Divider, Drawer, Group, Paper, Stack, Text } from '@mantine/core';
import { PERMISSIONS, type TableSession } from '@restaurant/shared';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { SummaryRow } from '@/components/ui/summary-row';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { OrderStatusBadge, PaymentStatusBadge } from '@/features/orders/components/order-badges';
import { OrderItemList } from '@/features/orders/components/order-item-list';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatTime } from '@/lib/format-date';
import { diningApi } from '../api/dining.api';
import { useTableSession } from '../hooks/use-dining';
import { TableOrderModal } from './table-order-modal';
import { TablePaymentModal } from './table-payment-modal';
import { TableTransferModal } from './table-transfer-modal';

type ActiveModal = 'order' | 'pay' | 'move' | 'merge' | null;

function SessionContent({ session, onClose }: { session: TableSession; onClose: () => void }) {
  const { can } = usePermissions();
  const [modal, setModal] = useState<ActiveModal>(null);
  const closeModal = () => setModal(null);
  const closeTable = useServiceMutation({
    mutationFn: () => diningApi.closeTable(session.id),
    successMessage: `Đã dọn bàn ${session.table.name}`,
    onSuccess: onClose,
  });
  const isUnpaid = session.unpaidAmount > 0;
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        {session.guests} khách, mở lúc {formatTime(session.openedAt)} bởi {session.openedBy}
        {session.customer && `. Khách thành viên: ${session.customer.name}`}
      </Text>
      <Group gap="xs">
        <Button onClick={() => setModal('order')}>Gọi món</Button>
        {isUnpaid && can(PERMISSIONS.PAYMENT_CONFIRM) && (
          <Button variant="light" onClick={() => setModal('pay')}>
            Thanh toán
          </Button>
        )}
        <Button variant="default" onClick={() => setModal('move')}>
          Chuyển bàn
        </Button>
        <Button variant="default" onClick={() => setModal('merge')}>
          Gộp bàn
        </Button>
        {!isUnpaid && (
          <Button
            variant="default"
            loading={closeTable.isPending}
            onClick={() =>
              openConfirmModal({
                title: 'Khách đã về',
                message: 'Đóng bàn này để đón khách mới? Các lượt gọi đã làm xong sẽ được hoàn thành.',
                confirmLabel: 'Đóng bàn',
                onConfirm: () => closeTable.mutate(),
              })
            }
          >
            Đóng bàn
          </Button>
        )}
      </Group>
      <Divider />
      {session.orders.length === 0 && <EmptyState title="Bàn chưa gọi món" />}
      {session.orders.map((order) => (
        <Paper key={order.id} p="md">
          <Group justify="space-between" mb="sm">
            <Text fw={600} size="sm">
              {formatTime(order.createdAt)}, {order.code}
            </Text>
            <Group gap={6}>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </Group>
          </Group>
          <OrderItemList order={order} showKitchenStatus />
        </Paper>
      ))}
      {session.orders.length > 0 && (
        <Stack gap="xs">
          <SummaryRow label="Cả bàn" amount={session.total} />
          <SummaryRow label="Còn phải trả" amount={session.unpaidAmount} isTotal />
        </Stack>
      )}
      {modal === 'order' && <TableOrderModal session={session} onClose={closeModal} />}
      {modal === 'pay' && <TablePaymentModal session={session} onClose={closeModal} />}
      {(modal === 'move' || modal === 'merge') && (
        <TableTransferModal
          session={session}
          mode={modal}
          onClose={() => {
            closeModal();
            if (modal === 'merge') onClose();
          }}
        />
      )}
    </Stack>
  );
}

export function TableSessionDrawer({ sessionId, onClose }: { sessionId: number; onClose: () => void }) {
  const query = useTableSession(sessionId);
  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size="lg"
      title={query.data ? `Bàn ${query.data.table.name}` : 'Bàn'}
      closeButtonProps={{ 'aria-label': 'Đóng' }}
      styles={{ title: { fontWeight: 700 } }}
    >
      <QueryState query={query}>{(session) => <SessionContent session={session} onClose={onClose} />}</QueryState>
    </Drawer>
  );
}
