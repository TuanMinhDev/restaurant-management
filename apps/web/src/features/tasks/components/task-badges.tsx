import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const TaskStatusBadge = createStatusBadge(TASK_STATUS_LABELS, {
  TODO: 'gray',
  DOING: 'turmeric',
  DONE: 'leaf',
  CANCELLED: 'gray',
});

export const TaskPriorityBadge = createStatusBadge(TASK_PRIORITY_LABELS, {
  LOW: 'gray',
  NORMAL: 'blue',
  HIGH: 'red',
});
