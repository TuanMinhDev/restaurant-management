import type { Metadata } from 'next';
import { PhotoCreditsView } from '@/features/menu/components/photo-credits-view';

export const metadata: Metadata = { title: 'Nguồn ảnh' };

export default function PhotoCreditsPage() {
  return <PhotoCreditsView />;
}
