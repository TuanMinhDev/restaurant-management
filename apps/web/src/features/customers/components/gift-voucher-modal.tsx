import { NumberInput, SimpleGrid, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { personalVoucherSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { notifySuccess } from '@/lib/notify';
import { customerApi } from '../api/customer.api';

type GiftFormValues = { amount: number; validDays: number; reason: string };

export function GiftVoucherModal({ customerId, onClose }: { customerId: number; onClose: () => void }) {
  const form = useForm<GiftFormValues>({
    initialValues: { amount: 50_000, validDays: 30, reason: '' },
    validate: zod4Resolver(personalVoucherSchema),
  });
  const give = useServiceFormMutation(form, {
    mutationFn: (values: GiftFormValues) => customerApi.giveVoucher(customerId, values),
    onSuccess: ({ code }: { code: string }) => {
      notifySuccess(`Đã tặng mã ${code}`);
      onClose();
    },
  });
  return (
    <FormModal
      title="Tặng mã giảm giá"
      submitLabel="Tặng mã"
      isSubmitting={give.isPending}
      onSubmit={form.onSubmit((values) => give.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={2}>
        <MoneyInput label="Số tiền giảm" {...form.getInputProps('amount')} />
        <NumberInput label="Dùng trong" suffix=" ngày" min={1} max={365} {...form.getInputProps('validDays')} />
      </SimpleGrid>
      <TextInput label="Lý do tặng" data-autofocus {...form.getInputProps('reason')} />
    </FormModal>
  );
}
