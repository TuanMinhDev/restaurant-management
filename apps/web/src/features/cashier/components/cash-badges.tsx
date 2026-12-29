import { Text } from '@mantine/core';
import { CASH_SESSION_STATUS_LABELS, formatCurrency } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const CashSessionStatusBadge = createStatusBadge(CASH_SESSION_STATUS_LABELS, {
  OPEN: 'blue',
  CLOSED: 'orange',
  REVIEWED: 'leaf',
});

export function CashDifference({ amount }: { amount: number | null }) {
  if (amount === null) return null;
  if (amount === 0) return <Text size="sm">Khớp</Text>;
  return (
    <Text size="sm" fw={600} c={amount < 0 ? 'red.8' : 'orange.8'}>
      {amount < 0 ? 'Thiếu' : 'Thừa'} {formatCurrency(Math.abs(amount))}
    </Text>
  );
}
