import { Group, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CashSessionDetail, closeCashSessionSchema, formatCurrency } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { cashierApi } from '../api/cashier.api';
import { CashDifference } from './cash-badges';

type CloseFormValues = { countedCash: number | ''; note: string };

export function CloseSessionModal({ session, onClose }: { session: CashSessionDetail; onClose: () => void }) {
  const form = useForm<CloseFormValues>({
    initialValues: { countedCash: '', note: '' },
    validate: zod4Resolver(closeCashSessionSchema),
  });
  const close = useServiceFormMutation(form, {
    mutationFn: (values: CloseFormValues) =>
      cashierApi.close(session.branch.id, { countedCash: Number(values.countedCash), note: values.note }),
    successMessage: 'Đã chốt ca tiền',
    onSuccess: onClose,
  });
  const { countedCash } = form.values;
  return (
    <FormModal
      title="Chốt ca tiền"
      submitLabel="Chốt ca"
      isSubmitting={close.isPending}
      onSubmit={form.onSubmit((values) => close.mutate(values))}
      onClose={onClose}
    >
      <Text size="sm">
        Theo phần mềm, trong két phải có <b>{formatCurrency(session.totals.expectedCash)}</b>.
      </Text>
      <MoneyInput label="Tiền đếm được" data-autofocus {...form.getInputProps('countedCash')} />
      {countedCash !== '' && (
        <Group gap="xs">
          <Text size="sm" c="dimmed">
            Chênh lệch
          </Text>
          <CashDifference amount={countedCash - session.totals.expectedCash} />
        </Group>
      )}
      <Textarea
        label="Ghi chú"
        description="Bắt buộc khi tiền bị lệch"
        autosize
        minRows={2}
        {...form.getInputProps('note')}
      />
    </FormModal>
  );
}
