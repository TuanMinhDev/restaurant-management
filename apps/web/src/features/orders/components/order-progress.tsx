import { Box, Group, Text } from '@mantine/core';
import { ORDER_FLOWS, ORDER_STATUS_LABELS, type OrderStatus, type OrderType } from '@restaurant/shared';
import classes from './order-progress.module.css';

interface OrderProgressProps {
  type: OrderType;
  status: OrderStatus;
}

export function OrderProgress({ type, status }: OrderProgressProps) {
  if (status === 'CANCELLED') return null;
  const flow = ORDER_FLOWS[type];
  const currentIndex = flow.indexOf(status);
  return (
    <Box>
      <Text fz={28} fw={800} lts={-0.6}>
        {ORDER_STATUS_LABELS[status]}
      </Text>
      <Group gap={6} mt="sm" wrap="nowrap" role="img" aria-label={`Bước ${currentIndex + 1} trên ${flow.length}`}>
        {flow.map((step, index) => (
          <span key={step} className={classes.step} data-done={index <= currentIndex || undefined} />
        ))}
      </Group>
    </Box>
  );
}
