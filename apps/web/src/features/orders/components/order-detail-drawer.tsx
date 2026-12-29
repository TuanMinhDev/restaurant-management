import { Divider, Drawer, Group, Stack } from '@mantine/core';
import { QueryState } from '@/components/ui/query-state';
import { useOrder } from '../hooks/use-orders';
import { OrderActions } from './order-actions';
import { OrderStatusBadge, PaymentStatusBadge } from './order-badges';
import { OrderDeliveryPartner } from './order-delivery-partner';
import { OrderInfo } from './order-info';
import { OrderItemList } from './order-item-list';
import { OrderPrintButtons } from './order-print-buttons';
import { OrderTimeline } from './order-timeline';

interface OrderDetailDrawerProps {
  orderId: number;
  onClose: () => void;
}

export function OrderDetailDrawer({ orderId, onClose }: OrderDetailDrawerProps) {
  const query = useOrder(orderId);
  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size="lg"
      title={query.data ? `Đơn ${query.data.code}` : 'Đơn hàng'}
      closeButtonProps={{ 'aria-label': 'Đóng' }}
      styles={{ title: { fontWeight: 700 } }}
    >
      <QueryState query={query}>
        {(order) => (
          <Stack>
            <Group gap="xs">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </Group>
            <OrderDeliveryPartner order={order} />
            <OrderActions order={order} />
            <Group gap="sm">
              <OrderPrintButtons orderId={order.id} />
            </Group>
            <Divider />
            <OrderItemList order={order} showKitchenStatus />
            <Divider />
            <OrderInfo order={order} />
            <Divider />
            <OrderTimeline history={order.history} />
          </Stack>
        )}
      </QueryState>
    </Drawer>
  );
}
