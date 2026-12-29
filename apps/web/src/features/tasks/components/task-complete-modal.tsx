import { Text, Textarea } from '@mantine/core';
import type { Task } from '@restaurant/shared';
import { type FormEvent, useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { taskApi } from '../api/task.api';

export function TaskCompleteModal({ task, onClose }: { task: Task; onClose: () => void }) {
  const [note, setNote] = useState('');
  const complete = useServiceMutation({
    mutationFn: () => taskApi.setStatus(task.id, { status: 'DONE', note }),
    successMessage: 'Đã báo xong việc',
    onSuccess: onClose,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    complete.mutate();
  };
  return (
    <FormModal
      title="Báo xong việc"
      submitLabel="Đã xong"
      isSubmitting={complete.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Text size="sm">{task.title}</Text>
      <Textarea
        label="Ghi chú kết quả"
        description="Không bắt buộc"
        autosize
        minRows={2}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.currentTarget.value)}
      />
    </FormModal>
  );
}
