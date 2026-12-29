import {
  HANDOVER_STATUS_LABELS,
  type HandoverStatus,
  REGISTRATION_STATUS_LABELS,
  REVIEW_STATUS_LABELS,
  type RegistrationStatus,
  type ReviewStatus,
  SCHEDULE_STATUS_LABELS,
  SWAP_STATUS_LABELS,
  type ScheduleStatus,
  type SwapStatus,
} from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const ReviewStatusBadge = createStatusBadge<ReviewStatus>(REVIEW_STATUS_LABELS, {
  PENDING: 'turmeric',
  APPROVED: 'leaf',
  REJECTED: 'red',
  CANCELLED: 'gray',
});

export const SwapStatusBadge = createStatusBadge<SwapStatus>(SWAP_STATUS_LABELS, {
  PENDING_COWORKER: 'turmeric',
  PENDING_MANAGER: 'turmeric',
  APPROVED: 'leaf',
  DECLINED: 'red',
  REJECTED: 'red',
  CANCELLED: 'gray',
});

export const RegistrationStatusBadge = createStatusBadge<RegistrationStatus>(REGISTRATION_STATUS_LABELS, {
  PENDING: 'turmeric',
  ASSIGNED: 'leaf',
  STANDBY: 'blue',
  REJECTED: 'gray',
});

export const ScheduleStatusBadge = createStatusBadge<ScheduleStatus>(SCHEDULE_STATUS_LABELS, {
  DRAFT: 'gray',
  OPEN: 'turmeric',
  PUBLISHED: 'leaf',
});

export const HandoverStatusBadge = createStatusBadge<HandoverStatus>(HANDOVER_STATUS_LABELS, {
  PENDING: 'turmeric',
  ACCEPTED: 'leaf',
  DISPUTED: 'red',
});
