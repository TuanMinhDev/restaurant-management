import { SegmentedControl, Select, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory, cashMovementSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { cashierApi } from '../api/cashier.api';

type MovementFormValues = {
  kind: 'CASH_IN' | 'CASH_OUT';
  amount: number;
  reason: string;
  expenseCategory: ExpenseCategory | null;
};

export function CashMovementModal({ branchId, onClose }: { branchId: number; onClose: () => void }) {
  const form = useForm<MovementFormValues>({
    initialValues: { kind: 'CASH_OUT', amount: 0, reason: '', expenseCategory: 'SUPPLIES' },
    validate: zod4Resolver(cashMovementSchema),
  });
  const isPaying = form.values.kind === 'CASH_OUT';
  const add = useServiceFormMutation(form, {
    mutationFn: (values: MovementFormValues) => cashierApi.addMovement(branchId, values),
    successMessage: 'Đã ghi vào ca tiền',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Thu, chi tiền mặt"
      isSubmitting={add.isPending}
      onSubmit={form.onSubmit((values) =>
        add.mutate({ ...values, expenseCategory: isPaying ? values.expenseCategory : null }),
      )}
      onClose={onClose}
    >
      <SegmentedControl
        fullWidth
        aria-label="Loại"
        data={[
          { value: 'CASH_OUT', label: 'Chi ra' },
          { value: 'CASH_IN', label: 'Thu vào' },
        ]}
        {...form.getInputProps('kind')}
      />
      <MoneyInput label="Số tiền" data-autofocus {...form.getInputProps('amount')} />
      {isPaying && (
        <Select
          label="Nhóm chi phí"
          description="Bỏ trống nếu chỉ rút tiền nộp ngân hàng"
          clearable
          data={labelsToOptions(EXPENSE_CATEGORY_LABELS)}
          {...form.getInputProps('expenseCategory')}
        />
      )}
      <TextInput label="Nội dung" {...form.getInputProps('reason')} />
    </FormModal>
  );
}
