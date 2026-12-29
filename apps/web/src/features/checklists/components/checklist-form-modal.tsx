import { ActionIcon, Button, Group, Select, SimpleGrid, Stack, Switch, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  CHECKLIST_MOMENT_LABELS,
  type ChecklistMoment,
  type ChecklistTemplate,
  checklistTemplateSchema,
} from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { createUuid } from '@/lib/create-uuid';
import { labelsToOptions } from '@/lib/to-options';
import { TimeInput } from '@/components/ui/time-input';
import { checklistApi } from '../api/checklist.api';

type ChecklistFormValues = {
  name: string;
  moment: ChecklistMoment;
  dueTime: string;
  isActive: boolean;
  items: { key: string; id?: number; label: string }[];
};

interface ChecklistFormModalProps {
  branchId: number;
  template: ChecklistTemplate | null;
  onClose: () => void;
}

export function ChecklistFormModal({ branchId, template, onClose }: ChecklistFormModalProps) {
  const form = useForm<ChecklistFormValues>({
    initialValues: {
      name: template?.name ?? '',
      moment: template?.moment ?? 'OPENING',
      dueTime: template?.dueTime ?? '',
      isActive: template?.isActive ?? true,
      items: template?.items.map((item) => ({ ...item, key: String(item.id) })) ?? [{ key: 'first', label: '' }],
    },
    validate: zod4Resolver(checklistTemplateSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: ChecklistFormValues) =>
      template ? checklistApi.updateTemplate(template.id, values) : checklistApi.createTemplate(branchId, values),
    successMessage: 'Đã lưu checklist',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={template ? 'Sửa checklist' : 'Thêm checklist'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên checklist" {...form.getInputProps('name')} />
      <SimpleGrid cols={2}>
        <Select
          label="Thời điểm"
          allowDeselect={false}
          data={labelsToOptions(CHECKLIST_MOMENT_LABELS)}
          {...form.getInputProps('moment')}
        />
        <TimeInput label="Xong trước" {...form.getInputProps('dueTime')} />
      </SimpleGrid>
      <Stack gap="xs">
        <Text size="sm" fw={500}>
          Việc cần làm
        </Text>
        {form.values.items.map(({ key }, index) => (
          <Group key={key} gap="xs" wrap="nowrap" align="flex-start">
            <TextInput aria-label={`Việc ${index + 1}`} flex={1} {...form.getInputProps(`items.${index}.label`)} />
            <ActionIcon
              variant="subtle"
              color="red"
              size="lg"
              aria-label={`Bỏ việc ${index + 1}`}
              disabled={form.values.items.length === 1}
              onClick={() => form.removeListItem('items', index)}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        ))}
        <Button
          variant="light"
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={() => form.insertListItem('items', { key: createUuid(), label: '' })}
          style={{ alignSelf: 'flex-start' }}
        >
          Thêm việc
        </Button>
      </Stack>
      <Switch label="Đang sử dụng" {...form.getInputProps('isActive', { type: 'checkbox' })} />
    </FormModal>
  );
}
