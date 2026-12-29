import { Progress, Stack, Text } from '@mantine/core';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';

type DeliveryRules = Pick<PublicBranch, 'minDeliverySubtotal' | 'freeDeliverySubtotal'>;

function getGoal({ minDeliverySubtotal, freeDeliverySubtotal }: DeliveryRules, subtotal: number) {
  if (subtotal < minDeliverySubtotal) {
    const missing = formatCurrency(minDeliverySubtotal - subtotal);
    return { target: minDeliverySubtotal, message: `Mua thêm ${missing} để đủ đơn giao tối thiểu` };
  }
  if (freeDeliverySubtotal === null) return null;
  if (subtotal >= freeDeliverySubtotal) return { target: subtotal, message: 'Đơn này được miễn phí giao hàng' };
  return {
    target: freeDeliverySubtotal,
    message: `Mua thêm ${formatCurrency(freeDeliverySubtotal - subtotal)} để được miễn phí giao hàng`,
  };
}

export function DeliveryGoal({ rules, subtotal }: { rules: DeliveryRules; subtotal: number }) {
  const goal = getGoal(rules, subtotal);
  if (!goal) return null;
  return (
    <Stack gap={6}>
      <Text size="xs">{goal.message}</Text>
      <Progress value={(subtotal / goal.target) * 100} size="sm" aria-label={goal.message} />
    </Stack>
  );
}
