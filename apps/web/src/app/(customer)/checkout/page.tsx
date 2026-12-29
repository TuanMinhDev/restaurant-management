import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { CheckoutView } from '@/features/orders/components/checkout-view';

export const metadata: Metadata = { title: 'Đặt món' };

export default function CheckoutPage() {
  return (
    <AuthGuard>
      <CheckoutView />
    </AuthGuard>
  );
}
