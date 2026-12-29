import { Button, Group, Paper, Stack } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { TwoLineText } from '@/components/ui/two-line-text';
import type { Benefits } from '../hooks/use-benefits';
import { useMyVouchers } from '../hooks/use-promotions';
import { getVoucherSummary } from '../lib';

export function MyVoucherPicker({ benefits }: { benefits: Benefits }) {
  const { data: vouchers = [] } = useMyVouchers();
  const [isOpen, { toggle, close }] = useDisclosure();
  if (vouchers.length === 0 || benefits.voucherCode) return null;
  return (
    <Stack gap="xs">
      <Button variant="subtle" size="compact-sm" w="fit-content" onClick={toggle}>
        {isOpen ? 'Ẩn mã của bạn' : `Xem ${vouchers.length} mã của bạn`}
      </Button>
      {isOpen &&
        vouchers.map((voucher) => (
          <Paper key={voucher.id} p="sm">
            <Group justify="space-between" wrap="nowrap">
              <TwoLineText title={voucher.code} description={getVoucherSummary(voucher)} />
              <Button
                size="xs"
                variant="light"
                onClick={() => {
                  benefits.applyVoucher(voucher.code);
                  close();
                }}
              >
                Dùng
              </Button>
            </Group>
          </Paper>
        ))}
    </Stack>
  );
}
