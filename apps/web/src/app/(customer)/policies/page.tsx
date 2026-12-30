import type { Metadata } from 'next';
import { PolicyView } from '@/features/site/components/policy-view';

export const metadata: Metadata = { title: 'Chính sách và điều khoản' };

export default function PolicyPage() {
  return <PolicyView />;
}
