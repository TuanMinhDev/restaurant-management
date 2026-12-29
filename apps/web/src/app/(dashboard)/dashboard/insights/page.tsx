import type { Metadata } from 'next';
import { InsightView } from '@/features/insights/components/insight-view';

export const metadata: Metadata = { title: 'Gợi ý vận hành' };

export default function InsightsPage() {
  return <InsightView />;
}
