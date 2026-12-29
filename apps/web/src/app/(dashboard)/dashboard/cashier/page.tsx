import type { Metadata } from 'next';
import { CashierView } from '@/features/cashier/components/cashier-view';

export const metadata: Metadata = { title: 'Thu ngân' };

export default function CashierPage() {
  return <CashierView />;
}
