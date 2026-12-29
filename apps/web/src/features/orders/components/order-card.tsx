import { Group, Paper, Text } from '@mantine/core';
import { type OrderSummary, formatCurrency } from '@restaurant/shared';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { formatDateTime } from '@/lib/format-date';
import { OrderStatusBadge } from './order-badges';

export function OrderCard({ order }: { order: OrderSummary }) {
  return (
    <Paper component={Link} href={ROUTES.order(order.id)} p="md" c="inherit" td="none" display="block">
      <Group justify="space-between">
        <Text fw={600}>{order.code}</Text>
        <OrderStatusBadge status={order.status} />
      </Group>
      <Text size="sm" mt={6} lineClamp={2}>
        {order.itemsPreview}
      </Text>
      <Group justify="space-between" mt="sm">
        <Text size="xs" c="dimmed">
          {formatDateTime(order.createdAt)} · {order.branch.name}
        </Text>
        <Text fw={700} size="sm">
          {formatCurrency(order.total)}
        </Text>
      </Group>
    </Paper>
  );
}
