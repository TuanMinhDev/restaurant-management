import { Group, Text } from '@mantine/core';
import { formatCurrency } from '@restaurant/shared';

interface SummaryRowProps {
  label: string;
  amount: number;
  isTotal?: boolean;
}

export function SummaryRow({ label, amount, isTotal }: SummaryRowProps) {
  return (
    <Group justify="space-between">
      <Text size={isTotal ? 'md' : 'sm'} fw={isTotal ? 700 : 400} c={isTotal ? undefined : 'dimmed'}>
        {label}
      </Text>
      <Text size={isTotal ? 'lg' : 'sm'} fw={isTotal ? 700 : 500}>
        {formatCurrency(amount)}
      </Text>
    </Group>
  );
}
