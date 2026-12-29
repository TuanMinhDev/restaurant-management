import { COMPLAINT_STATUS_LABELS } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const ComplaintStatusBadge = createStatusBadge(COMPLAINT_STATUS_LABELS, {
  OPEN: 'red',
  PROCESSING: 'turmeric',
  RESOLVED: 'leaf',
  REJECTED: 'gray',
});
