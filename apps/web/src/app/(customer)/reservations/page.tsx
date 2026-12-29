import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { MyReservationView } from '@/features/dining/components/my-reservation-view';

export const metadata: Metadata = { title: 'Đặt bàn' };

export default function MyReservationsPage() {
  return (
    <AuthGuard>
      <MyReservationView />
    </AuthGuard>
  );
}
