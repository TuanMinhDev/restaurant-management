import { Text, Timeline } from '@mantine/core';
import { ORDER_STATUS_LABELS, type OrderStatusEntry } from '@restaurant/shared';
import { formatDateTime } from '@/lib/format-date';

export function OrderTimeline({ history }: { history: OrderStatusEntry[] }) {
  return (
    <Timeline active={history.length} bulletSize={14} lineWidth={2}>
      {history.map(({ id, toStatus, note, changedBy, createdAt }) => (
        <Timeline.Item key={id} title={ORDER_STATUS_LABELS[toStatus]}>
          <Text size="xs" c="dimmed">
            {formatDateTime(createdAt)}
            {changedBy && ` · ${changedBy}`}
          </Text>
          {note && <Text size="xs">{note}</Text>}
        </Timeline.Item>
      ))}
    </Timeline>
  );
}
