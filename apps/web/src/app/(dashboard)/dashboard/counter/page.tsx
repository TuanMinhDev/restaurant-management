import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { CounterOrderView } from '@/features/orders/components/counter-order-view';

export const metadata: Metadata = { title: 'Bán tại quầy' };

export default function CounterPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.ORDER_CREATE]}>
      <CounterOrderView />
    </AuthGuard>
  );
}
