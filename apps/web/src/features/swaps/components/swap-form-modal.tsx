import { Select, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import type { MyShift } from '@restaurant/shared';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatWeekday } from '@/lib/format-date';
import { toOptions } from '@/lib/to-options';
import { swapApi } from '../api/swap.api';
import { useSwapCandidates } from '../hooks/use-swaps';

const MIN_REASON_LENGTH = 3;

type SwapFormValues = { coworkerId: string | null; targetAssignmentId: string | null; reason: string };

interface SwapFormModalProps {
  shift: MyShift;
  onClose: () => void;
}

const describeShift = ({ name, date, startTime, endTime }: MyShift) =>
  `${name}, ${formatWeekday(date)}, ${startTime} - ${endTime}`;

export function SwapFormModal({ shift, onClose }: SwapFormModalProps) {
  const { data: candidates = [], isSuccess } = useSwapCandidates(shift.assignmentId);
  const form = useForm<SwapFormValues>({
    initialValues: { coworkerId: null, targetAssignmentId: null, reason: '' },
    validate: {
      coworkerId: (value) => (value ? null : 'Chọn đồng nghiệp'),
      reason: (value) => (value.trim().length < MIN_REASON_LENGTH ? 'Nhập lý do' : null),
    },
  });
  const coworker = candidates.find(({ id }) => String(id) === form.values.coworkerId);
  const create = useWorkforceFormMutation(form, {
    mutationFn: ({ coworkerId, targetAssignmentId, reason }: SwapFormValues) =>
      swapApi.create({
        sourceAssignmentId: shift.assignmentId,
        coworkerId: Number(coworkerId),
        targetAssignmentId: targetAssignmentId ? Number(targetAssignmentId) : null,
        reason,
      }),
    successMessage: 'Đã gửi đề nghị đổi ca',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Xin đổi ca"
      submitLabel="Gửi đề nghị"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <Text size="sm">Ca của bạn: {describeShift(shift)}</Text>
      <Select
        label="Đổi với"
        placeholder={isSuccess && candidates.length === 0 ? 'Không có ai cùng vị trí rảnh giờ này' : 'Chọn đồng nghiệp'}
        data={toOptions(candidates)}
        {...form.getInputProps('coworkerId')}
        onChange={(coworkerId) => form.setValues({ coworkerId, targetAssignmentId: null })}
      />
      <Select
        label="Nhận lại ca"
        placeholder="Không nhận ca nào, nhờ làm thay"
        clearable
        disabled={!coworker}
        data={coworker?.shifts.map((item) => ({ value: String(item.assignmentId), label: describeShift(item) })) ?? []}
        {...form.getInputProps('targetAssignmentId')}
      />
      <Textarea label="Lý do" autosize minRows={2} {...form.getInputProps('reason')} />
    </FormModal>
  );
}
