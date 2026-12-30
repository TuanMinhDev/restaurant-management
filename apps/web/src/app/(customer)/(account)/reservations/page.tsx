import type { Metadata } from 'next';
import { MyReservationView } from '@/features/dining/components/my-reservation-view';

export const metadata: Metadata = { title: 'Đặt bàn' };

export default function MyReservationsPage() {
  return <MyReservationView />;
}
