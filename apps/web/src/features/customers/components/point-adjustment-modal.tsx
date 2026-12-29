import { NumberInput, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CustomerDetail, pointAdjustmentSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { customerApi } from '../api/customer.api';

type PointFormValues = { points: number; reason: string };

export function PointAdjustmentModal({ customer, onClose }: { customer: CustomerDetail; onClose: () => void }) {
  const form = useForm<PointFormValues>({
    initialValues: { points: 0, reason: '' },
    validate: zod4Resolver(pointAdjustmentSchema),
  });
  const adjust = useServiceFormMutation(form, {
    mutationFn: (values: PointFormValues) => customerApi.adjustPoints(customer.id, values),
    successMessage: 'Đã điều chỉnh điểm',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Điều chỉnh điểm"
      isSubmitting={adjust.isPending}
      onSubmit={form.onSubmit((values) => adjust.mutate(values))}
      onClose={onClose}
    >
      <NumberInput
        label="Số điểm"
        description={`Đang có ${customer.points} điểm. Nhập số âm để trừ.`}
        allowDecimal={false}
        data-autofocus
        {...form.getInputProps('points')}
      />
      <TextInput label="Lý do" {...form.getInputProps('reason')} />
    </FormModal>
  );
}
