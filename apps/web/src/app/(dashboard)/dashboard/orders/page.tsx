import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { OrderListView } from '@/features/orders/components/order-list-view';

export const metadata: Metadata = { title: 'Đơn hàng' };

export default function OrdersPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.ORDER_VIEW]}>
      <OrderListView />
    </AuthGuard>
  );
}
