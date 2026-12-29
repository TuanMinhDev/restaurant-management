import type { Metadata } from 'next';
import { KpiView } from '@/features/performance/components/kpi-view';

export const metadata: Metadata = { title: 'Đánh giá KPI' };

export default function KpiPage() {
  return <KpiView />;
}
