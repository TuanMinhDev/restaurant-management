import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { MyOrderView } from '@/features/orders/components/my-order-view';

export const metadata: Metadata = { title: 'Theo dõi đơn' };

export default async function MyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const orderId = Number((await params).id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();
  return (
    <AuthGuard>
      <MyOrderView orderId={orderId} />
    </AuthGuard>
  );
}
