import { NumberInput } from '@mantine/core';
import { POINT_VALUE, formatCurrency } from '@restaurant/shared';
import type { Benefits } from '../hooks/use-benefits';

export function PointsField({ benefits, balance }: { benefits: Benefits; balance: number }) {
  if (balance === 0) return null;
  return (
    <NumberInput
      label="Dùng điểm"
      description={`Có ${balance} điểm, mỗi điểm trừ ${formatCurrency(POINT_VALUE)}`}
      min={0}
      max={balance}
      allowDecimal={false}
      value={benefits.pointsUsed}
      error={benefits.pointsError}
      onChange={(value) => benefits.setPoints(Number(value) || 0)}
    />
  );
}
