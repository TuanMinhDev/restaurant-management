import { Select, SimpleGrid, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  ADJUSTMENT_KIND_LABELS,
  type AdjustmentKind,
  type Reference,
  adjustmentSchema,
  getStoreDate,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { MonthInput } from '@/components/ui/month-input';
import { payrollApi } from '../api/payroll.api';

type AdjustmentFormValues = {
  branchId: string;
  userId: string | null;
  month: string;
  kind: AdjustmentKind;
  amount: number;
  reason: string;
};

const { ADVANCE, REIMBURSEMENT } = ADJUSTMENT_KIND_LABELS;

interface AdjustmentFormModalProps {
  branches: Reference[];
  employees?: Reference[];
  onClose: () => void;
}

export function AdjustmentFormModal({ branches, employees, onClose }: AdjustmentFormModalProps) {
  const form = useForm<AdjustmentFormValues>({
    initialValues: {
      branchId: String(branches[0]?.id ?? ''),
      userId: null,
      month: getStoreDate().slice(0, 7),
      kind: employees ? 'BONUS' : 'ADVANCE',
      amount: 0,
      reason: '',
    },
    validate: zod4Resolver(adjustmentSchema),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: AdjustmentFormValues) => payrollApi.createAdjustment(values),
    successMessage: 'Đã gửi duyệt',
    onSuccess: onClose,
  });
  const submit = (values: AdjustmentFormValues) => {
    if (employees && !values.userId) form.setFieldError('userId', 'Chọn nhân viên');
    else create.mutate(values);
  };
  return (
    <FormModal
      title={employees ? 'Thêm khoản cộng trừ lương' : 'Xin tạm ứng, hoàn chi phí'}
      submitLabel="Gửi duyệt"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit(submit)}
      onClose={onClose}
    >
      {employees && (
        <Select
          label="Nhân viên"
          placeholder="Chọn nhân viên"
          searchable
          data={toOptions(employees)}
          {...form.getInputProps('userId')}
        />
      )}
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Loại"
          allowDeselect={false}
          data={labelsToOptions(employees ? ADJUSTMENT_KIND_LABELS : { ADVANCE, REIMBURSEMENT })}
          {...form.getInputProps('kind')}
        />
        <MoneyInput label="Số tiền" {...form.getInputProps('amount')} />
        <MonthInput label="Tính vào lương tháng" {...form.getInputProps('month')} />
        {branches.length > 1 && (
          <Select
            label="Chi nhánh"
            allowDeselect={false}
            data={toOptions(branches)}
            {...form.getInputProps('branchId')}
          />
        )}
      </SimpleGrid>
      <Textarea label="Lý do" autosize minRows={2} {...form.getInputProps('reason')} />
    </FormModal>
  );
}
