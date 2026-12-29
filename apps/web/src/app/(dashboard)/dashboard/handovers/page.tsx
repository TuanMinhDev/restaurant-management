import type { Metadata } from 'next';
import { HandoverView } from '@/features/handovers/components/handover-view';

export const metadata: Metadata = { title: 'Bàn giao ca' };

export default function HandoversPage() {
  return <HandoverView />;
}
