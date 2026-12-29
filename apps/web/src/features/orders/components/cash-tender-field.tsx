import { Button, Group, Stack } from '@mantine/core';
import { formatCurrency } from '@restaurant/shared';
import { MoneyInput } from '@/components/ui/money-input';
import { SummaryRow } from '@/components/ui/summary-row';

const BANKNOTES = [50_000, 100_000, 200_000, 500_000];

interface CashTenderFieldProps {
  total: number;
  value: number | null;
  onChange: (value: number | null) => void;
}

export function CashTenderField({ total, value, onChange }: CashTenderFieldProps) {
  const isShort = value !== null && value < total;
  return (
    <Stack gap="xs">
      <MoneyInput
        label="Khách đưa"
        placeholder="Đưa vừa đủ"
        value={value ?? ''}
        error={isShort && 'Chưa đủ tiền'}
        onChange={(next) => onChange(next === '' ? null : Number(next))}
      />
      <Group gap={6}>
        {BANKNOTES.filter((amount) => amount >= total).map((amount) => (
          <Button key={amount} size="compact-sm" variant="default" onClick={() => onChange(amount)}>
            {formatCurrency(amount)}
          </Button>
        ))}
      </Group>
      {value !== null && !isShort && <SummaryRow label="Tiền thối" amount={value - total} />}
    </Stack>
  );
}
