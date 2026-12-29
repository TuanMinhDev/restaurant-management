import { Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Position, type PositionInput, positionSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { employeeApi } from '../api/employee.api';

interface PositionFormModalProps {
  position: Position | null;
  onClose: () => void;
}

export function PositionFormModal({ position, onClose }: PositionFormModalProps) {
  const form = useForm<PositionInput>({
    initialValues: { name: position?.name ?? '', isActive: position?.isActive ?? true },
    validate: zod4Resolver(positionSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: PositionInput) =>
      position ? employeeApi.updatePosition(position.id, values) : employeeApi.createPosition(values),
    successMessage: 'Đã lưu vị trí',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={position ? 'Sửa vị trí' : 'Thêm vị trí'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên vị trí" data-autofocus {...form.getInputProps('name')} />
      <Switch label="Đang sử dụng" {...form.getInputProps('isActive', { type: 'checkbox' })} />
    </FormModal>
  );
}
