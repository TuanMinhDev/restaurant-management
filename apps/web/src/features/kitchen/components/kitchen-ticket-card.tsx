import { Badge, Box, Button, Group, Paper, Text } from '@mantine/core';
import { type KitchenTicket, getServiceLabel } from '@restaurant/shared';
import { formatTime } from '@/lib/format-date';
import { useUpdateTicketStatus } from '../hooks/use-kitchen';
import { KitchenItemRow } from './kitchen-item-row';

const TARGET_MINUTES = 10;
const MS_PER_MINUTE = 60_000;

interface KitchenTicketCardProps {
  ticket: KitchenTicket;
  branchId: number;
  now: number;
}

export function KitchenTicketCard({ ticket, branchId, now }: KitchenTicketCardProps) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(ticket.confirmedAt)) / MS_PER_MINUTE));
  const isDone = ticket.items.every(({ status }) => status === 'DONE');
  const update = useUpdateTicketStatus(ticket.orderId);
  const hasQueued = ticket.items.some(({ status }) => status === 'QUEUED');
  const isLate = !isDone && minutes >= TARGET_MINUTES;
  return (
    <Paper style={{ overflow: 'hidden', borderColor: isLate ? 'var(--mantine-color-red-5)' : undefined }}>
      <Group justify="space-between" p="md" wrap="nowrap">
        <Box>
          <Text fw={800} fz={26} lh={1.2}>
            {ticket.queueNumber ?? ticket.code}
          </Text>
          <Text size="sm" c="dimmed">
            {ticket.tableName ? `Bàn ${ticket.tableName}` : getServiceLabel(ticket)} · nhận lúc{' '}
            {formatTime(ticket.confirmedAt)}
          </Text>
        </Box>
        <Badge size="lg" color={isDone ? 'leaf' : isLate ? 'red' : 'gray'}>
          {isDone ? 'Đã xong' : `${minutes} phút`}
        </Badge>
      </Group>
      {ticket.note && (
        <Text size="sm" fw={600} c="red.8" px="md" pb="sm">
          Cả đơn: {ticket.note}
        </Text>
      )}
      {ticket.items.map((item) => (
        <KitchenItemRow key={item.id} item={item} branchId={branchId} />
      ))}
      {!isDone && ticket.items.length > 1 && (
        <Box p="md">
          <Button
            fullWidth
            variant="light"
            loading={update.isPending}
            onClick={() => update.mutate(hasQueued ? 'COOKING' : 'DONE')}
          >
            {hasQueued ? 'Bắt đầu cả đơn' : 'Xong cả đơn'}
          </Button>
        </Box>
      )}
    </Paper>
  );
}
