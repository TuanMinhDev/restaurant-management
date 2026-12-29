import type { Metadata } from 'next';
import { ReportView } from '@/features/reports/components/report-view';

export const metadata: Metadata = { title: 'Báo cáo' };

export default function ReportsPage() {
  return <ReportView />;
}
