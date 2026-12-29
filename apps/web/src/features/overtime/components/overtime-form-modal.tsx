import { NumberInput, Select, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { diffMinutes, formatMinutes, getShiftRange, getStoreDate, overtimeSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { MonthInput } from '@/components/ui/month-input';
import { useMyTimesheet } from '@/features/timesheets/hooks/use-timesheets';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatWeekday } from '@/lib/format-date';
import { overtimeApi } from '../api/overtime.api';

type OvertimeFormValues = { assignmentId: string | null; minutes: number; reason: string };

const MIN_OVERTIME_MINUTES = 15;

export function OvertimeFormModal({ onClose }: { onClose: () => void }) {
  const [month, setMonth] = useState(() => getStoreDate().slice(0, 7));
  const { data, isLoading } = useMyTimesheet(month);
  const form = useForm<OvertimeFormValues>({
    initialValues: { assignmentId: null, minutes: 30, reason: '' },
    validate: zod4Resolver(overtimeSchema),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: OvertimeFormValues) => overtimeApi.create(values),
    successMessage: 'Đã gửi giờ làm thêm',
    onSuccess: onClose,
  });
  const shifts = (data?.days ?? []).flatMap(({ shift, attendance, isLocked }) => {
    if (isLocked || !attendance?.checkOutAt) return [];
    const { endsAt } = getShiftRange(shift.date, shift.startTime, shift.endTime);
    const available = diffMinutes(endsAt, new Date(attendance.checkOutAt));
    return available < MIN_OVERTIME_MINUTES ? [] : [{ shift, available }];
  });
  const selectShift = (assignmentId: string | null) => {
    const available = shifts.find(({ shift }) => String(shift.assignmentId) === assignmentId)?.available;
    form.setValues({ assignmentId, ...(available && { minutes: available }) });
  };
  return (
    <FormModal
      title="Báo giờ làm thêm"
      submitLabel="Gửi duyệt"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <MonthInput
        value={month}
        onChange={(next) => {
          setMonth(next);
          form.setFieldValue('assignmentId', null);
        }}
      />
      <Select
        label="Ca đã làm"
        placeholder="Chọn ca"
        description={
          !isLoading && shifts.length === 0
            ? 'Tháng này chưa có ca nào ra trễ hơn giờ kết thúc từ 15 phút'
            : 'Chỉ hiện ca bạn ra trễ hơn giờ kết thúc từ 15 phút'
        }
        data={shifts.map(({ shift, available }) => ({
          value: String(shift.assignmentId),
          label: `${formatWeekday(shift.date)}, ${shift.name}, thêm ${formatMinutes(available)}`,
        }))}
        {...form.getInputProps('assignmentId')}
        onChange={selectShift}
      />
      <NumberInput label="Số phút làm thêm" min={15} max={480} step={15} {...form.getInputProps('minutes')} />
      <Textarea label="Lý do" autosize minRows={2} {...form.getInputProps('reason')} />
    </FormModal>
  );
}
