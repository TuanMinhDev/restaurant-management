import {
  PURCHASE_ORDER_STATUS_LABELS,
  PURCHASE_REQUEST_STATUS_LABELS,
  type PurchaseOrderStatus,
  type PurchaseRequestStatus,
} from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const PurchaseRequestStatusBadge = createStatusBadge<PurchaseRequestStatus>(PURCHASE_REQUEST_STATUS_LABELS, {
  PENDING: 'turmeric',
  APPROVED: 'leaf',
  REJECTED: 'red',
  ORDERED: 'blue',
});

export const PurchaseOrderStatusBadge = createStatusBadge<PurchaseOrderStatus>(PURCHASE_ORDER_STATUS_LABELS, {
  ORDERED: 'turmeric',
  CONFIRMED: 'blue',
  PARTIAL: 'turmeric',
  RECEIVED: 'leaf',
  CANCELLED: 'gray',
});
