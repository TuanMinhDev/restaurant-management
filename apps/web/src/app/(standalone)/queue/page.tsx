import type { Metadata } from 'next';
import { QueueDisplayView } from '@/features/orders/components/queue-display-view';

export const metadata: Metadata = { title: 'Màn hình gọi số' };

export default function QueuePage() {
  return <QueueDisplayView />;
}
