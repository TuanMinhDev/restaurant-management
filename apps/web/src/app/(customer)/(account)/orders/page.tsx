import type { Metadata } from 'next';
import { MyOrdersView } from '@/features/orders/components/my-orders-view';

export const metadata: Metadata = { title: 'Đơn của tôi' };

export default function MyOrdersPage() {
  return <MyOrdersView />;
}
