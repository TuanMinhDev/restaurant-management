import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { LEAVE_TYPE_LABELS, type LeaveType, getStoreDate, leaveRequestSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { leaveApi } from '../api/leave.api';

type LeaveFormValues = { type: LeaveType; startDate: string; endDate: string; reason: string };

export function LeaveFormModal({ onClose }: { onClose: () => void }) {
  const today = getStoreDate();
  const form = useForm<LeaveFormValues>({
    initialValues: { type: 'ANNUAL', startDate: today, endDate: today, reason: '' },
    validate: zod4Resolver(leaveRequestSchema),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: LeaveFormValues) => leaveApi.create(values),
    successMessage: 'Đã gửi đơn nghỉ',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Xin nghỉ"
      submitLabel="Gửi đơn"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <Select
        label="Loại nghỉ"
        allowDeselect={false}
        data={labelsToOptions(LEAVE_TYPE_LABELS)}
        {...form.getInputProps('type')}
      />
      <SimpleGrid cols={2}>
        <TextInput type="date" label="Từ ngày" min={today} {...form.getInputProps('startDate')} />
        <TextInput type="date" label="Đến ngày" min={form.values.startDate} {...form.getInputProps('endDate')} />
      </SimpleGrid>
      <Textarea label="Lý do" autosize minRows={2} {...form.getInputProps('reason')} />
    </FormModal>
  );
}
