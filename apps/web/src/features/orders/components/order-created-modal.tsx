import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { type CreatedOrder, formatCurrency } from '@restaurant/shared';
import { OrderPrintButtons } from './order-print-buttons';

export interface CompletedSale {
  order: CreatedOrder;
  change: number;
}

export function OrderCreatedModal({ sale, onClose }: { sale: CompletedSale; onClose: () => void }) {
  const { order, change } = sale;
  return (
    <Modal opened onClose={onClose} title={`Đã tạo đơn ${order.code}`}>
      <Stack align="center" gap="xs" ta="center">
        <Text c="dimmed">Số gọi khách</Text>
        <Text fz={72} fw={800} lh={1}>
          {order.queueNumber}
        </Text>
        {change > 0 && (
          <Text fz={20} fw={700}>
            Thối lại {formatCurrency(change)}
          </Text>
        )}
        <Group mt="md" justify="center">
          <OrderPrintButtons orderId={order.id} />
          <Button onClick={onClose} data-autofocus>
            Đơn tiếp theo
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
