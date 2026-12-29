import { Group, Text } from '@mantine/core';
import type { Task } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { formatDateTime } from '@/lib/format-date';
import { TaskPriorityBadge, TaskStatusBadge } from './task-badges';

export const taskColumns: Column<Task>[] = [
  {
    header: 'Việc',
    render: ({ title, description, priority }) => (
      <TwoLineText
        title={
          <Group gap="xs">
            {title}
            {priority === 'HIGH' && <TaskPriorityBadge status={priority} />}
          </Group>
        }
        description={description}
      />
    ),
  },
  { header: 'Người làm', render: ({ assignee }) => assignee?.name ?? 'Ai trong chi nhánh cũng nhận được' },
  {
    header: 'Hạn',
    render: ({ dueAt, isOverdue }) => (
      <Text size="sm" c={isOverdue ? 'red' : undefined}>
        {dueAt ? `${formatDateTime(dueAt)}${isOverdue ? ', quá hạn' : ''}` : 'Không có'}
      </Text>
    ),
  },
  {
    header: 'Trạng thái',
    render: ({ status, completionNote }) => (
      <TwoLineText title={<TaskStatusBadge status={status} />} description={completionNote} />
    ),
  },
];
