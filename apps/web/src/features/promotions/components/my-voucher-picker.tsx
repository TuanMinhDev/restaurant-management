import { Button, Stack } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { Benefits } from '../hooks/use-benefits';
import { useMyVouchers } from '../hooks/use-promotions';
import { VoucherTicket } from './voucher-ticket';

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
          <VoucherTicket
            key={voucher.id}
            voucher={voucher}
            action={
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
            }
          />
        ))}
    </Stack>
  );
}
