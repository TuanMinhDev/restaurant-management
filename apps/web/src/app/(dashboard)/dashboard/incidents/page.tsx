import type { Metadata } from 'next';
import { IncidentView } from '@/features/incidents/components/incident-view';

export const metadata: Metadata = { title: 'Sự cố' };

export default function IncidentsPage() {
  return <IncidentView />;
}
