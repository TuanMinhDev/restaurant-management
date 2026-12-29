import { Badge, Group } from '@mantine/core';
import {
  DOCUMENT_STATUS_LABELS,
  type DocumentStatus,
  STOCKTAKE_STATUS_LABELS,
  STOCK_ALERT_LABELS,
  type StockAlert,
  type StocktakeStatus,
  TRANSFER_STATUS_LABELS,
  type TransferStatus,
} from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

const ALERT_COLORS: Record<StockAlert, string> = {
  NEGATIVE: 'red',
  OUT: 'red',
  LOW: 'turmeric',
  EXPIRED: 'red',
  EXPIRING: 'turmeric',
  OVER: 'gray',
};

export function StockAlertBadges({ alerts }: { alerts: StockAlert[] }) {
  if (alerts.length === 0) return <Badge>Đủ hàng</Badge>;
  return (
    <Group gap={4}>
      {alerts.map((alert) => (
        <Badge key={alert} color={ALERT_COLORS[alert]}>
          {STOCK_ALERT_LABELS[alert]}
        </Badge>
      ))}
    </Group>
  );
}

export const DocumentStatusBadge = createStatusBadge<DocumentStatus>(DOCUMENT_STATUS_LABELS, {
  PENDING: 'turmeric',
  APPROVED: 'leaf',
  REJECTED: 'red',
});

export const TransferStatusBadge = createStatusBadge<TransferStatus>(TRANSFER_STATUS_LABELS, {
  REQUESTED: 'turmeric',
  IN_TRANSIT: 'blue',
  RECEIVED: 'leaf',
  REJECTED: 'red',
  CANCELLED: 'gray',
});

export const StocktakeStatusBadge = createStatusBadge<StocktakeStatus>(STOCKTAKE_STATUS_LABELS, {
  COUNTING: 'blue',
  SUBMITTED: 'turmeric',
  APPROVED: 'leaf',
  CANCELLED: 'gray',
});
