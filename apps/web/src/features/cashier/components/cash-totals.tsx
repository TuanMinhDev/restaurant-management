import { Divider, Stack } from '@mantine/core';
import type { CashSessionDetail } from '@restaurant/shared';
import { SummaryRow } from '@/components/ui/summary-row';

export function CashTotals({ session }: { session: CashSessionDetail }) {
  const { totals, openingFloat } = session;
  return (
    <Stack gap="xs">
      <SummaryRow label="Tiền đầu ca" amount={openingFloat} />
      <SummaryRow label="Bán hàng tiền mặt" amount={totals.cashSales} />
      <SummaryRow label="Thu khác" amount={totals.cashIn} />
      <SummaryRow label="Hoàn tiền mặt" amount={-totals.cashRefunds} />
      <SummaryRow label="Chi trong ca" amount={-totals.cashOut} />
      <Divider />
      <SummaryRow label="Tiền phải có trong két" amount={totals.expectedCash} isTotal />
      <SummaryRow label="Chuyển khoản đã ghi trong ca" amount={totals.transferSales} />
    </Stack>
  );
}
