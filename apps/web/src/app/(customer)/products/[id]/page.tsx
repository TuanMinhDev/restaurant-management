import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/features/menu/components/product-detail-view';

export const metadata: Metadata = { title: 'Chi tiết món' };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const productId = Number((await params).id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();
  return <ProductDetailView productId={productId} />;
}
