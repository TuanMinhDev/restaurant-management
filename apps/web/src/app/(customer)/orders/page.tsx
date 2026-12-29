import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { MyOrdersView } from '@/features/orders/components/my-orders-view';

export const metadata: Metadata = { title: 'Đơn của tôi' };

export default function MyOrdersPage() {
  return (
    <AuthGuard>
      <MyOrdersView />
    </AuthGuard>
  );
}
