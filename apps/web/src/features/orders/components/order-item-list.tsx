import { Badge, Group, Stack, Text } from '@mantine/core';
import {
  KITCHEN_STATUS_LABELS,
  type KitchenStatus,
  type OrderDetail,
  POINT_VALUE,
  formatCurrency,
} from '@restaurant/shared';
import { SummaryRow } from '@/components/ui/summary-row';

const KITCHEN_COLORS: Record<KitchenStatus, string> = { QUEUED: 'gray', COOKING: 'blue', DONE: 'leaf' };

interface OrderItemListProps {
  order: OrderDetail;
  showKitchenStatus?: boolean;
}

export function OrderItemList({ order, showKitchenStatus }: OrderItemListProps) {
  return (
    <Stack gap="sm">
      {order.items.map((item) => (
        <Group key={item.id} justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={2}>
            <Text size="sm" fw={600}>
              {item.quantity} × {item.productName}
            </Text>
            {item.options.length > 0 && (
              <Text size="xs" c="dimmed">
                {item.options.map(({ optionName }) => optionName).join(', ')}
              </Text>
            )}
            {item.note && (
              <Text size="xs" c="dimmed">
                Ghi chú: {item.note}
              </Text>
            )}
          </Stack>
          <Stack gap={4} align="flex-end">
            <Text size="sm">{formatCurrency(item.lineTotal)}</Text>
            {showKitchenStatus && (
              <Badge size="sm" color={KITCHEN_COLORS[item.kitchenStatus]}>
                {KITCHEN_STATUS_LABELS[item.kitchenStatus]}
              </Badge>
            )}
          </Stack>
        </Group>
      ))}
      <SummaryRow label="Tạm tính" amount={order.subtotal} />
      {order.type === 'DELIVERY' && <SummaryRow label="Phí giao hàng" amount={order.deliveryFee} />}
      {order.discountAmount > 0 && (
        <SummaryRow
          label={order.voucherCode ? `Mã giảm giá ${order.voucherCode}` : 'Giảm giá'}
          amount={-order.discountAmount}
        />
      )}
      {order.pointsUsed > 0 && (
        <SummaryRow label={`Dùng ${order.pointsUsed} điểm`} amount={-order.pointsUsed * POINT_VALUE} />
      )}
      <SummaryRow label="Tổng cộng" amount={order.total} isTotal />
    </Stack>
  );
}
