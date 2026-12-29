import { PAYROLL_STATUS_LABELS, type PayrollStatus } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const PayrollStatusBadge = createStatusBadge<PayrollStatus>(PAYROLL_STATUS_LABELS, {
  DRAFT: 'gray',
  PENDING: 'turmeric',
  APPROVED: 'blue',
  PAID: 'leaf',
});
