import { Button, Group, Select, Stack, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { COMPLAINT_KIND_LABELS, type ComplaintKind, customerComplaintSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { Section } from '@/components/ui/section';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { feedbackApi } from '../api/feedback.api';
import { useMyComplaints } from '../hooks/use-feedback';
import { ComplaintStatusBadge } from './complaint-status-badge';

type ComplaintFormValues = { orderId: number; kind: ComplaintKind; description: string };

function CustomerComplaintModal({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const form = useForm<ComplaintFormValues>({
    initialValues: { orderId, kind: 'FOOD', description: '' },
    validate: zod4Resolver(customerComplaintSchema),
  });
  const submit = useServiceFormMutation(form, {
    mutationFn: async (values: ComplaintFormValues) => {
      await feedbackApi.submitComplaint(values);
    },
    successMessage: 'Đã gửi. Cửa hàng sẽ phản hồi sớm.',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Báo vấn đề với đơn này"
      submitLabel="Gửi"
      isSubmitting={submit.isPending}
      onSubmit={form.onSubmit((values) => submit.mutate(values))}
      onClose={onClose}
    >
      <Select
        label="Về việc"
        allowDeselect={false}
        data={labelsToOptions(COMPLAINT_KIND_LABELS)}
        {...form.getInputProps('kind')}
      />
      <Textarea label="Chuyện gì đã xảy ra?" autosize minRows={3} {...form.getInputProps('description')} />
    </FormModal>
  );
}

export function OrderComplaintSection({ orderId }: { orderId: number }) {
  const { data = [] } = useMyComplaints();
  const [isCreating, setIsCreating] = useState(false);
  const complaints = data.filter((complaint) => complaint.orderId === orderId);
  return (
    <>
      {complaints.length > 0 && (
        <Section title="Vấn đề đã báo">
          <Stack>
            {complaints.map(({ id, kind, status, description, resolution, voucherCode }) => (
              <Stack key={id} gap={4}>
                <Group justify="space-between">
                  <Text size="sm" fw={600}>
                    {COMPLAINT_KIND_LABELS[kind]}
                  </Text>
                  <ComplaintStatusBadge status={status} />
                </Group>
                <Text size="sm">{description}</Text>
                {resolution && (
                  <Text size="sm" c="dimmed">
                    Cửa hàng trả lời: {resolution}
                    {voucherCode && `. Mã giảm giá tặng bạn: ${voucherCode}`}
                  </Text>
                )}
              </Stack>
            ))}
          </Stack>
        </Section>
      )}
      <Button variant="subtle" onClick={() => setIsCreating(true)}>
        Báo vấn đề với đơn này
      </Button>
      {isCreating && <CustomerComplaintModal orderId={orderId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
