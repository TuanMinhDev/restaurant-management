import { Button, Group, SegmentedControl, Stack, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Complaint, complaintResolveSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { feedbackApi } from '../api/feedback.api';

type ResolveFormValues = { isAccepted: boolean; resolution: string; compensation: number };

export function ComplaintResolveForm({ complaint, onResolved }: { complaint: Complaint; onResolved: () => void }) {
  const form = useForm<ResolveFormValues>({
    initialValues: { isAccepted: true, resolution: '', compensation: 0 },
    validate: zod4Resolver(complaintResolveSchema),
  });
  const resolve = useServiceFormMutation(form, {
    mutationFn: (values: ResolveFormValues) =>
      feedbackApi.resolveComplaint(complaint.id, {
        ...values,
        compensation: values.isAccepted ? values.compensation : 0,
      }),
    successMessage: 'Đã đóng khiếu nại',
    onSuccess: onResolved,
  });
  const { isAccepted } = form.values;
  return (
    <form onSubmit={form.onSubmit((values) => resolve.mutate(values))} noValidate>
      <Stack>
        <SegmentedControl
          fullWidth
          aria-label="Kết quả"
          data={[
            { value: 'accept', label: 'Khách đúng' },
            { value: 'reject', label: 'Không chấp nhận' },
          ]}
          value={isAccepted ? 'accept' : 'reject'}
          onChange={(value) => form.setFieldValue('isAccepted', value === 'accept')}
        />
        <Textarea label="Cách giải quyết" autosize minRows={2} {...form.getInputProps('resolution')} />
        {isAccepted && complaint.customerId && (
          <MoneyInput
            label="Tặng mã giảm giá bồi thường"
            description="Để 0 nếu không bồi thường"
            {...form.getInputProps('compensation')}
          />
        )}
        <Group justify="flex-end">
          <Button type="submit" loading={resolve.isPending}>
            Đóng khiếu nại
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
