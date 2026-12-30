import type { Metadata } from 'next';
import { StoresView } from '@/features/branches/components/stores-view';

export const metadata: Metadata = { title: 'Cửa hàng' };

export default function StoresPage() {
  return <StoresView />;
}
