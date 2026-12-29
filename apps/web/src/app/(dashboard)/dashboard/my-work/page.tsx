import type { Metadata } from 'next';
import { MyWorkView } from '@/features/my-work/components/my-work-view';

export const metadata: Metadata = { title: 'Việc của tôi' };

export default function MyWorkPage() {
  return <MyWorkView />;
}
