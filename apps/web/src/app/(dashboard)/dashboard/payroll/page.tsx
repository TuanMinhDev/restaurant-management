import type { Metadata } from 'next';
import { PayrollView } from '@/features/payroll/components/payroll-view';

export const metadata: Metadata = { title: 'Tiền lương' };

export default function PayrollPage() {
  return <PayrollView />;
}
