import type { Metadata } from 'next';
import { HelpView } from '@/features/site/components/help-view';

export const metadata: Metadata = { title: 'Hỗ trợ' };

export default function HelpPage() {
  return <HelpView />;
}
