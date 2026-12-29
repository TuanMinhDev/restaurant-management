import { Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { kpiReplySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { kpiApi } from '../api/kpi.api';

export function KpiReplyModal({ reviewId, onClose }: { reviewId: number; onClose: () => void }) {
  const form = useForm({ initialValues: { reply: '' }, validate: zod4Resolver(kpiReplySchema) });
  const acknowledge = useWorkforceFormMutation(form, {
    mutationFn: ({ reply }: { reply: string }) => kpiApi.acknowledge(reviewId, reply),
    successMessage: 'Đã xác nhận',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Xác nhận đã xem KPI"
      submitLabel="Xác nhận"
      isSubmitting={acknowledge.isPending}
      onSubmit={form.onSubmit((values) => acknowledge.mutate(values))}
      onClose={onClose}
    >
      <Textarea label="Phản hồi" description="Không bắt buộc" autosize minRows={3} {...form.getInputProps('reply')} />
    </FormModal>
  );
}
