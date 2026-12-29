import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PrintOrderView } from '@/features/orders/components/print-order-view';

export const metadata: Metadata = { title: 'In đơn' };

export default async function PrintOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const orderId = Number((await params).id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();
  return <PrintOrderView orderId={orderId} />;
}
