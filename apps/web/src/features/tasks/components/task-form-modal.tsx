import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { TASK_PRIORITY_LABELS, type Task, type TaskPriority, taskSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateTimeInput } from '@/components/ui/date-time-input';
import { FormModal } from '@/components/ui/form-modal';
import { AssigneeSelect } from '@/features/employees/components/assignee-select';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { taskApi } from '../api/task.api';

type TaskFormValues = {
  branchId: number;
  title: string;
  description: string;
  priority: TaskPriority;
  assigneeId: string | null;
  dueAt: string | null;
};

interface TaskFormModalProps {
  branchId: number;
  task: Task | null;
  onClose: () => void;
}

export function TaskFormModal({ branchId, task, onClose }: TaskFormModalProps) {
  const form = useForm<TaskFormValues>({
    initialValues: {
      branchId,
      title: task?.title ?? '',
      description: task?.description ?? '',
      priority: task?.priority ?? 'NORMAL',
      assigneeId: task?.assignee ? String(task.assignee.id) : null,
      dueAt: task?.dueAt ?? null,
    },
    validate: zod4Resolver(taskSchema),
  });
  const save = useServiceFormMutation(form, {
    mutationFn: async (values: TaskFormValues) => {
      await taskApi.save(values, task?.id);
    },
    successMessage: task ? 'Đã sửa công việc' : 'Đã giao việc',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={task ? 'Sửa công việc' : 'Giao việc'}
      submitLabel={task ? 'Lưu' : 'Giao việc'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Việc cần làm" data-autofocus {...form.getInputProps('title')} />
      <Textarea label="Chi tiết" autosize minRows={2} {...form.getInputProps('description')} />
      <AssigneeSelect
        label="Giao cho"
        placeholder="Ai trong chi nhánh cũng nhận được"
        clearable
        branchId={branchId}
        {...form.getInputProps('assigneeId')}
      />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <DateTimeInput label="Hạn" {...form.getInputProps('dueAt')} />
        <Select
          label="Mức độ"
          allowDeselect={false}
          data={labelsToOptions(TASK_PRIORITY_LABELS)}
          {...form.getInputProps('priority')}
        />
      </SimpleGrid>
    </FormModal>
  );
}
