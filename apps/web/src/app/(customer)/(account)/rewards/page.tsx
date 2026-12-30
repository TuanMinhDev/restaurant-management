import type { Metadata } from 'next';
import { RewardsView } from '@/features/promotions/components/rewards-view';

export const metadata: Metadata = { title: 'Điểm và ưu đãi' };

export default function RewardsPage() {
  return <RewardsView />;
}
