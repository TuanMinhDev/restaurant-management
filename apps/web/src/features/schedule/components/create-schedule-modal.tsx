import { Radio, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type ScheduleQuery, type ScheduleSource, addDays, toStoreDateTime } from '@restaurant/shared';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format-date';
import { scheduleApi } from '../api/schedule.api';

const SOURCES: { value: ScheduleSource; label: string; description: string }[] = [
  { value: 'TEMPLATE', label: 'Theo mẫu ca', description: 'Mỗi ngày có đủ các ca đã khai báo trong mẫu' },
  { value: 'PREVIOUS_WEEK', label: 'Sao chép tuần trước', description: 'Giữ nguyên các ca, chưa xếp người' },
  { value: 'EMPTY', label: 'Lịch trống', description: 'Tự thêm từng ca' },
];
const DEADLINE_DAYS_BEFORE = 2;
const DEADLINE_TIME = '20:00';

const MIN_NOTICE_MS = 3 * 60 * 60 * 1000;

function getDefaultDeadline(weekStart: string) {
  const preferred = toStoreDateTime(addDays(weekStart, -DEADLINE_DAYS_BEFORE), DEADLINE_TIME);
  return new Date(Math.max(preferred.getTime(), Date.now() + MIN_NOTICE_MS)).toISOString();
}

type CreateScheduleValues = { source: ScheduleSource; deadline: string };

interface CreateScheduleModalProps extends ScheduleQuery {
  branchId: number;
  onClose: () => void;
}

export function CreateScheduleModal({ branchId, weekStart, onClose }: CreateScheduleModalProps) {
  const form = useForm<CreateScheduleValues>({
    initialValues: { source: 'TEMPLATE', deadline: toDateTimeInput(getDefaultDeadline(weekStart)) },
    validate: { deadline: (value) => (value ? null : 'Chọn hạn đăng ký') },
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: ({ source, deadline }: CreateScheduleValues) =>
      scheduleApi.create({
        branchId,
        weekStart,
        source,
        registrationDeadline: fromDateTimeInput(deadline).toISOString(),
      }),
    successMessage: 'Đã tạo lịch',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Tạo lịch tuần"
      submitLabel="Tạo lịch"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <Radio.Group label="Cách tạo" {...form.getInputProps('source')}>
        <Stack gap="xs" mt="xs">
          {SOURCES.map((source) => (
            <Radio key={source.value} {...source} />
          ))}
        </Stack>
      </Radio.Group>
      <TextInput type="datetime-local" label="Hạn đăng ký ca" {...form.getInputProps('deadline')} />
    </FormModal>
  );
}
