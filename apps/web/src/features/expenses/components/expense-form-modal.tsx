import { Input, Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type PaymentMethod,
  type Reference,
  expenseSchema,
  getStoreDate,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { PaymentMethodControl } from '@/components/ui/payment-method-control';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { expenseApi } from '../api/expense.api';

type ExpenseFormValues = {
  branchId: number;
  category: ExpenseCategory;
  amount: number;
  spentOn: string;
  description: string;
  vendor: string;
  method: PaymentMethod;
};

export function ExpenseFormModal({ branch, onClose }: { branch: Reference; onClose: () => void }) {
  const form = useForm<ExpenseFormValues>({
    initialValues: {
      branchId: branch.id,
      category: 'UTILITIES',
      amount: 0,
      spentOn: getStoreDate(),
      description: '',
      vendor: '',
      method: 'BANK_TRANSFER',
    },
    validate: zod4Resolver(expenseSchema),
  });
  const create = useServiceFormMutation(form, {
    mutationFn: async (values: ExpenseFormValues) => {
      await expenseApi.create(values);
    },
    successMessage: 'Đã gửi duyệt khoản chi',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={`Thêm khoản chi, ${branch.name}`}
      submitLabel="Gửi duyệt"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Nhóm"
          allowDeselect={false}
          data={labelsToOptions(EXPENSE_CATEGORY_LABELS)}
          {...form.getInputProps('category')}
        />
        <MoneyInput label="Số tiền" {...form.getInputProps('amount')} />
        <DateInput label="Ngày chi" maxDate={getStoreDate()} {...form.getInputProps('spentOn')} />
        <TextInput label="Trả cho" {...form.getInputProps('vendor')} />
      </SimpleGrid>
      <Textarea label="Nội dung" autosize minRows={2} {...form.getInputProps('description')} />
      <Input.Wrapper label="Trả bằng">
        <PaymentMethodControl {...form.getInputProps('method')} />
      </Input.Wrapper>
    </FormModal>
  );
}
