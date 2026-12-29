import type { Metadata } from 'next';
import { ChecklistView } from '@/features/checklists/components/checklist-view';

export const metadata: Metadata = { title: 'Checklist' };

export default function ChecklistsPage() {
  return <ChecklistView />;
}
