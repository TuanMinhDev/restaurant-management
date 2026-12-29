import type { Metadata } from 'next';
import { DiningView } from '@/features/dining/components/dining-view';

export const metadata: Metadata = { title: 'Bàn' };

export default function TablesPage() {
  return <DiningView />;
}
