import { Select } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type BoardShift, type ScheduleInfo, getWeekDates, shiftSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatWeekday } from '@/lib/format-date';
import { scheduleApi } from '../api/schedule.api';
import { type ShiftFormValues, toShiftFormValues, toShiftInput } from '../lib';
import { ShiftFields } from './shift-fields';

type DatedShiftValues = ShiftFormValues & { date: string };

interface ShiftFormModalProps {
  schedule: ScheduleInfo;
  shift: BoardShift | null;
  onClose: () => void;
}

export function ShiftFormModal({ schedule, shift, onClose }: ShiftFormModalProps) {
  const form = useForm<DatedShiftValues>({
    initialValues: { ...toShiftFormValues(shift), date: shift?.date ?? schedule.weekStart },
    validate: zod4Resolver(shiftSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: DatedShiftValues) =>
      shift
        ? scheduleApi.updateShift(shift.id, toShiftInput(values))
        : scheduleApi.createShift(schedule.id, toShiftInput(values)),
    successMessage: 'Đã lưu ca',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={shift ? 'Sửa ca' : 'Thêm ca'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <Select
        label="Ngày"
        allowDeselect={false}
        data={getWeekDates(schedule.weekStart).map((date) => ({ value: date, label: formatWeekday(date) }))}
        {...form.getInputProps('date')}
      />
      <ShiftFields form={form} />
    </FormModal>
  );
}
