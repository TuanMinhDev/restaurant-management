import type { Metadata } from 'next';
import { AboutView } from '@/features/site/components/about-view';

export const metadata: Metadata = { title: 'Về Tiệm Trà' };

export default function AboutPage() {
  return <AboutView />;
}
