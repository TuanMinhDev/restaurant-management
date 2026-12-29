import { SimpleGrid, Text, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type AttendanceTimes, type MyShift, attendanceRequestSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { formatClock } from '@/features/workforce/components/attendance-badges';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatWeekday } from '@/lib/format-date';
import { attendanceApi } from '../api/attendance.api';

type CorrectionValues = {
  kind: 'CORRECTION';
  assignmentId: number;
  checkInTime: string;
  checkOutTime: string;
  reason: string;
};

interface CorrectionModalProps {
  shift: MyShift;
  attendance: AttendanceTimes | null;
  onClose: () => void;
}

export function CorrectionModal({ shift, attendance, onClose }: CorrectionModalProps) {
  const form = useForm<CorrectionValues>({
    initialValues: {
      kind: 'CORRECTION',
      assignmentId: shift.assignmentId,
      checkInTime: '',
      checkOutTime: '',
      reason: '',
    },
    validate: zod4Resolver(attendanceRequestSchema),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: CorrectionValues) => attendanceApi.createRequest(values),
    successMessage: 'Đã gửi yêu cầu, chờ quản lý duyệt',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Xin sửa giờ công"
      submitLabel="Gửi yêu cầu"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <Text size="sm">
        {shift.name}, {formatWeekday(shift.date)}, {shift.startTime} - {shift.endTime}. Đang ghi nhận:{' '}
        {formatClock(attendance?.checkInAt)} - {formatClock(attendance?.checkOutAt)}
      </Text>
      <SimpleGrid cols={2}>
        <TextInput
          type="time"
          label="Giờ vào đúng"
          description="Bỏ trống nếu không sửa"
          {...form.getInputProps('checkInTime')}
        />
        <TextInput
          type="time"
          label="Giờ ra đúng"
          description="Bỏ trống nếu không sửa"
          {...form.getInputProps('checkOutTime')}
        />
      </SimpleGrid>
      <Textarea label="Lý do" autosize minRows={2} {...form.getInputProps('reason')} />
    </FormModal>
  );
}
