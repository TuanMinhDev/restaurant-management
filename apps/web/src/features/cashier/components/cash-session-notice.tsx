import { Alert, Button } from '@mantine/core';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useCurrentCashSession } from '../hooks/use-cashier';

export function CashSessionNotice({ branchId }: { branchId: number }) {
  const { data } = useCurrentCashSession(branchId);
  if (data !== null) return null;
  return (
    <Alert color="orange" title="Bạn chưa mở ca tiền">
      Mở ca và nhập tiền đầu ca thì mới thu, chi tiền mặt được.
      <Button component={Link} href={ROUTES.cashier} size="xs" mt="xs" display="block" w="fit-content">
        Mở ca tiền
      </Button>
    </Alert>
  );
}
