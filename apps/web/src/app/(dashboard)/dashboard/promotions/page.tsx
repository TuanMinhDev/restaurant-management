import type { Metadata } from 'next';
import { VoucherListView } from '@/features/promotions/components/voucher-list-view';

export const metadata: Metadata = { title: 'Khuyến mãi' };

export default function PromotionsPage() {
  return <VoucherListView />;
}
