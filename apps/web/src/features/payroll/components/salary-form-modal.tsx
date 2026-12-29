import { NumberInput, Select, SimpleGrid, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  ALLOWANCE_KIND_LABELS,
  type EmployeeSalary,
  PAY_TYPE_LABELS,
  PAY_TYPE_UNITS,
  type PayType,
  type SalaryAllowance,
  getStoreDate,
  salaryProfileSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { MoneyInput } from '@/components/ui/money-input';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { createUuid } from '@/lib/create-uuid';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { MonthInput } from '@/components/ui/month-input';
import { payrollApi } from '../api/payroll.api';

type SalaryFormValues = {
  branchId: string;
  effectiveFrom: string;
  payType: PayType;
  baseRate: number;
  standardShifts: number;
  overtimePercent: number;
  allowances: (SalaryAllowance & { key: string })[];
};

interface SalaryFormModalProps {
  salary: EmployeeSalary;
  branchId: number;
  onClose: () => void;
}

export function SalaryFormModal({ salary, branchId, onClose }: SalaryFormModalProps) {
  const { branches } = useWorkBranch();
  const current = salary.profiles[0];
  const form = useForm<SalaryFormValues>({
    initialValues: {
      branchId: String(current?.branch.id ?? branchId),
      effectiveFrom: getStoreDate().slice(0, 7),
      payType: current?.payType ?? 'HOURLY',
      baseRate: current?.baseRate ?? 25000,
      standardShifts: current?.standardShifts ?? 26,
      overtimePercent: current?.overtimePercent ?? 150,
      allowances: (current?.allowances ?? []).map((allowance) => ({ ...allowance, key: createUuid() })),
    },
    validate: zod4Resolver(salaryProfileSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: SalaryFormValues) => payrollApi.saveSalary(salary.employee.id, values),
    successMessage: 'Đã lưu mức lương',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={`Mức lương ${salary.employee.name}`}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Chi nhánh trả lương"
          allowDeselect={false}
          data={toOptions(branches)}
          {...form.getInputProps('branchId')}
        />
        <MonthInput label="Áp dụng từ tháng" {...form.getInputProps('effectiveFrom')} />
        <Select
          label="Cách tính"
          allowDeselect={false}
          data={labelsToOptions(PAY_TYPE_LABELS)}
          {...form.getInputProps('payType')}
        />
        <MoneyInput label={`Lương mỗi ${PAY_TYPE_UNITS[form.values.payType]}`} {...form.getInputProps('baseRate')} />
        <NumberInput label="Ca chuẩn mỗi tháng" min={1} max={31} {...form.getInputProps('standardShifts')} />
        <NumberInput
          label="Hệ số làm thêm"
          suffix="%"
          min={100}
          max={400}
          step={10}
          {...form.getInputProps('overtimePercent')}
        />
      </SimpleGrid>
      <LineEditor
        label="Phụ cấp"
        lines={form.values.allowances}
        addLabel="Thêm phụ cấp"
        error={form.errors.allowances}
        onAdd={() =>
          form.insertListItem('allowances', { key: createUuid(), name: '', kind: 'PER_SHIFT', amount: 20000 })
        }
        onRemove={(index) => form.removeListItem('allowances', index)}
      >
        {(_, index) => (
          <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="xs">
            <TextInput label="Tên" placeholder="Ăn ca" {...form.getInputProps(`allowances.${index}.name`)} />
            <Select
              label="Tính theo"
              allowDeselect={false}
              data={labelsToOptions(ALLOWANCE_KIND_LABELS)}
              {...form.getInputProps(`allowances.${index}.kind`)}
            />
            <MoneyInput label="Số tiền" {...form.getInputProps(`allowances.${index}.amount`)} />
          </SimpleGrid>
        )}
      </LineEditor>
    </FormModal>
  );
}
