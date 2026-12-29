import type { Metadata } from 'next';
import { PurchasingView } from '@/features/purchasing/components/purchasing-view';

export const metadata: Metadata = { title: 'Mua hàng' };

export default function PurchasingPage() {
  return <PurchasingView />;
}
