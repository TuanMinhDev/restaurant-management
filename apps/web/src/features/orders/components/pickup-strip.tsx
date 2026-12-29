import { Button, Group, Paper, Text } from '@mantine/core';
import type { QueueEntry } from '@restaurant/shared';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useUpdateOrderStatus } from '../hooks/use-order-actions';
import { useOrderQueue } from '../hooks/use-orders';

function PickupButton({ entry }: { entry: QueueEntry }) {
  const router = useRouter();
  const update = useUpdateOrderStatus(entry.orderId);
  const isPaid = entry.paymentStatus === 'PAID';
  return (
    <Button
      variant={isPaid ? 'light' : 'default'}
      size="xs"
      loading={update.isPending}
      onClick={() => (isPaid ? update.mutate('COMPLETED') : router.push(ROUTES.dashboardOrder(entry.orderId)))}
    >
      Số {entry.queueNumber}: {isPaid ? 'đã đưa khách' : 'thu tiền'}
    </Button>
  );
}

export function PickupStrip({ branchId }: { branchId: number }) {
  const { data } = useOrderQueue(branchId);
  if (!data?.ready.length) return null;
  return (
    <Paper p="sm" mb="md">
      <Group gap="xs">
        <Text size="sm" fw={600}>
          Đã pha xong
        </Text>
        {data.ready.map((entry) => (
          <PickupButton key={entry.orderId} entry={entry} />
        ))}
      </Group>
    </Paper>
  );
}
