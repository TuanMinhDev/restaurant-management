import type { Metadata } from 'next';
import { DashboardHome } from '@/components/layout/dashboard-home';

export const metadata: Metadata = { title: 'Tổng quan' };

export default function DashboardPage() {
  return <DashboardHome />;
}
