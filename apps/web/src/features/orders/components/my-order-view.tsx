'use client';

import { Alert, Button, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { type OrderDetail, isCancellableByCustomer, isOrderClosed } from '@restaurant/shared';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { OrderComplaintSection } from '@/features/feedback/components/order-complaint-section';
import { OrderReviewSection } from '@/features/feedback/components/order-review-section';
import { useCancelOrder } from '../hooks/use-order-actions';
import { useOrder } from '../hooks/use-orders';
import { useReorder } from '../hooks/use-reorder';
import { BankTransferInfo } from './bank-transfer-info';
import { PaymentStatusBadge } from './order-badges';
import { OrderInfo } from './order-info';
import { OrderItemList } from './order-item-list';
import { OrderProgress } from './order-progress';
import { OrderTimeline } from './order-timeline';

function MyOrder({ order }: { order: OrderDetail }) {
  const [isCancelling, { open, close }] = useDisclosure();
  const reorder = useReorder(order);
  const cancel = useCancelOrder(order.id, close);
  const isPickup = order.type === 'PICKUP' && !isOrderClosed(order.status);
  return (
    <Stack>
      <Group justify="space-between">
        <Text c="dimmed">Đơn {order.code}</Text>
        <PaymentStatusBadge status={order.paymentStatus} />
      </Group>
      <OrderProgress type={order.type} status={order.status} />
      {order.status === 'CANCELLED' && (
        <Alert color="gray" title="Đơn đã hủy">
          {order.cancelReason}
          {order.paymentStatus === 'PAID' && '. Cửa hàng đang xử lý hoàn tiền cho bạn.'}
        </Alert>
      )}
      {isPickup && order.queueNumber && (
        <Text>
          Số của bạn là <strong>{order.queueNumber}</strong>. Đọc số này khi tới lấy nước.
        </Text>
      )}
      {isOrderClosed(order.status) && (
        <Button loading={reorder.isPending} onClick={() => reorder.mutate()}>
          Đặt lại đơn này
        </Button>
      )}
      <BankTransferInfo order={order} />
      <Paper p="md">
        <OrderItemList order={order} />
      </Paper>
      <Paper p="md">
        <OrderInfo order={order} />
      </Paper>
      <Paper p="md">
        <Title order={2} fz={16} mb="md">
          Lịch sử đơn
        </Title>
        <OrderTimeline history={order.history} />
      </Paper>
      {order.status === 'COMPLETED' && <OrderReviewSection orderId={order.id} />}
      {['COMPLETED', 'CANCELLED'].includes(order.status) && <OrderComplaintSection orderId={order.id} />}
      {isCancellableByCustomer(order.status) && (
        <Button variant="subtle" color="red" onClick={open}>
          Hủy đơn
        </Button>
      )}
      {isCancelling && (
        <ReasonModal
          title="Hủy đơn"
          submitLabel="Hủy đơn"
          isSubmitting={cancel.isPending}
          onSubmit={cancel.mutate}
          onClose={close}
        />
      )}
    </Stack>
  );
}

export function MyOrderView({ orderId }: { orderId: number }) {
  const query = useOrder(orderId);
  return (
    <Container size="sm" py="xl">
      <QueryState query={query}>{(order) => <MyOrder order={order} />}</QueryState>
    </Container>
  );
}
