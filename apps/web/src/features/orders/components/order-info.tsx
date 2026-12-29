import { SimpleGrid, Stack, Text } from '@mantine/core';
import { type OrderDetail, PAYMENT_METHOD_LABELS, getServiceLabel } from '@restaurant/shared';
import { formatDateTime } from '@/lib/format-date';

function getFields(order: OrderDetail): [string, string | null][] {
  return [
    ['Số gọi khách', order.queueNumber ? String(order.queueNumber) : null],
    ['Khách hàng', order.customerName],
    ['Số điện thoại', order.customerPhone],
    ['Hình thức', getServiceLabel(order)],
    ['Bàn', order.tableName],
    ['Chi nhánh', order.branch.name],
    ['Địa chỉ giao', order.deliveryAddress],
    ['Thanh toán', PAYMENT_METHOD_LABELS[order.paymentMethod]],
    ['Đặt lúc', formatDateTime(order.createdAt)],
    ['Ghi chú', order.note],
    ['Lý do hủy', order.cancelReason],
  ];
}

export function OrderInfo({ order }: { order: OrderDetail }) {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
      {getFields(order)
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <Stack key={label} gap={0}>
            <Text size="xs" c="dimmed">
              {label}
            </Text>
            <Text size="sm">{value}</Text>
          </Stack>
        ))}
    </SimpleGrid>
  );
}
