import { Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import type { ScheduleInfo } from '@restaurant/shared';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format-date';
import { scheduleApi } from '../api/schedule.api';

interface OpenRegistrationModalProps {
  schedule: ScheduleInfo;
  onClose: () => void;
}

export function OpenRegistrationModal({ schedule, onClose }: OpenRegistrationModalProps) {
  const isOpen = schedule.status === 'OPEN';
  const form = useForm({
    initialValues: { registrationDeadline: toDateTimeInput(schedule.registrationDeadline) },
    validate: { registrationDeadline: (value) => (value ? null : 'Chọn hạn đăng ký') },
  });
  const open = useWorkforceFormMutation(form, {
    mutationFn: (deadline: string) => scheduleApi.open(schedule.id, fromDateTimeInput(deadline).toISOString()),
    successMessage: isOpen ? 'Đã đổi hạn đăng ký' : 'Đã mở đăng ký ca',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={isOpen ? 'Đổi hạn đăng ký' : 'Mở đăng ký ca'}
      submitLabel={isOpen ? 'Lưu' : 'Mở đăng ký'}
      isSubmitting={open.isPending}
      onSubmit={form.onSubmit(({ registrationDeadline }) => open.mutate(registrationDeadline))}
      onClose={onClose}
    >
      {!isOpen && <Text size="sm">Nhân viên của chi nhánh sẽ nhận thông báo để vào đăng ký.</Text>}
      <TextInput type="datetime-local" label="Hạn đăng ký" {...form.getInputProps('registrationDeadline')} />
    </FormModal>
  );
}
