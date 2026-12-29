import { INCIDENT_SEVERITY_LABELS, INCIDENT_STATUS_LABELS } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const IncidentStatusBadge = createStatusBadge(INCIDENT_STATUS_LABELS, {
  OPEN: 'red',
  PROCESSING: 'turmeric',
  RESOLVED: 'leaf',
});

export const IncidentSeverityBadge = createStatusBadge(INCIDENT_SEVERITY_LABELS, {
  MINOR: 'gray',
  MAJOR: 'turmeric',
  CRITICAL: 'red',
});
