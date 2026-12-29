import { RESERVATION_STATUS_LABELS } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const ReservationStatusBadge = createStatusBadge(RESERVATION_STATUS_LABELS, {
  PENDING: 'orange',
  CONFIRMED: 'blue',
  SEATED: 'leaf',
  CANCELLED: 'gray',
  NO_SHOW: 'red',
});
