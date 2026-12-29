import { useForm } from '@mantine/form';
import { type ShiftTemplate, shiftTemplateSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { scheduleApi } from '../api/schedule.api';
import { type ShiftFormValues, toShiftFormValues, toShiftInput } from '../lib';
import { ShiftFields } from './shift-fields';

interface TemplateFormModalProps {
  branchId: number;
  template: ShiftTemplate | null;
  onClose: () => void;
}

export function TemplateFormModal({ branchId, template, onClose }: TemplateFormModalProps) {
  const form = useForm<ShiftFormValues>({
    initialValues: toShiftFormValues(template),
    validate: zod4Resolver(shiftTemplateSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: ShiftFormValues) =>
      template
        ? scheduleApi.updateTemplate(template.id, toShiftInput(values))
        : scheduleApi.createTemplate(branchId, toShiftInput(values)),
    successMessage: 'Đã lưu mẫu ca',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={template ? 'Sửa mẫu ca' : 'Thêm mẫu ca'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <ShiftFields form={form} />
    </FormModal>
  );
}
