import { Button, Group } from '@mantine/core';
import type { Task } from '@restaurant/shared';
import { useState } from 'react';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { taskApi } from '../api/task.api';
import { TaskCompleteModal } from './task-complete-modal';

export function TaskActions({ task }: { task: Task }) {
  const [isCompleting, setIsCompleting] = useState(false);
  const start = useServiceMutation({
    mutationFn: () => taskApi.setStatus(task.id, { status: 'DOING', note: null }),
    successMessage: 'Đã nhận việc',
  });
  if (task.status !== 'TODO' && task.status !== 'DOING') return null;
  return (
    <Group gap="xs" justify="flex-end" wrap="nowrap">
      {task.status === 'TODO' && (
        <Button size="xs" variant="default" loading={start.isPending} onClick={() => start.mutate()}>
          Bắt đầu
        </Button>
      )}
      <Button size="xs" onClick={() => setIsCompleting(true)}>
        Xong
      </Button>
      {isCompleting && <TaskCompleteModal task={task} onClose={() => setIsCompleting(false)} />}
    </Group>
  );
}
