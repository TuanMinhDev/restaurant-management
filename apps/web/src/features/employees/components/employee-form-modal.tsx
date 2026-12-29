import { MultiSelect, Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  EMPLOYMENT_STATUS_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  type EmployeeInput,
  type EmployeeSummary,
  type EmploymentStatus,
  type EmploymentType,
  employeeSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { DateInput } from '@/components/ui/date-input';
import { employeeApi } from '../api/employee.api';
import { usePositions } from '../hooks/use-employees';

type EmployeeFormValues = {
  positionIds: string[];
  employmentType: EmploymentType;
  status: EmploymentStatus;
  hiredOn: string;
  contractEndsOn: string;
  emergencyContact: string;
  note: string;
};

interface EmployeeFormModalProps {
  employee: EmployeeSummary;
  onClose: () => void;
}

const toInput = ({ positionIds, ...values }: EmployeeFormValues): EmployeeInput => ({
  ...values,
  positionIds: positionIds.map(Number),
});

export function EmployeeFormModal({ employee, onClose }: EmployeeFormModalProps) {
  const { data: positions = [] } = usePositions();
  const currentIds = employee.positions.map(({ id }) => id);
  const form = useForm<EmployeeFormValues>({
    initialValues: {
      positionIds: currentIds.map(String),
      employmentType: employee.employmentType,
      status: employee.status,
      hiredOn: employee.hiredOn ?? '',
      contractEndsOn: employee.contractEndsOn ?? '',
      emergencyContact: employee.emergencyContact ?? '',
      note: employee.note ?? '',
    },
    validate: zod4Resolver(employeeSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: EmployeeFormValues) => employeeApi.update(employee.id, toInput(values)),
    successMessage: 'Đã lưu hồ sơ',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={employee.fullName}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <MultiSelect
        label="Vị trí làm được"
        description="Chỉ xếp được ca đúng các vị trí này"
        data={toOptions(positions.filter(({ id, isActive }) => isActive || currentIds.includes(id)))}
        {...form.getInputProps('positionIds')}
      />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Loại hình"
          allowDeselect={false}
          data={labelsToOptions(EMPLOYMENT_TYPE_LABELS)}
          {...form.getInputProps('employmentType')}
        />
        <Select
          label="Trạng thái"
          allowDeselect={false}
          data={labelsToOptions(EMPLOYMENT_STATUS_LABELS)}
          {...form.getInputProps('status')}
        />
        <DateInput label="Ngày vào làm" {...form.getInputProps('hiredOn')} />
        <DateInput label="Hết hạn hợp đồng" {...form.getInputProps('contractEndsOn')} />
      </SimpleGrid>
      <TextInput
        label="Người liên hệ khi khẩn cấp"
        placeholder="Tên và số điện thoại"
        {...form.getInputProps('emergencyContact')}
      />
      <Textarea label="Ghi chú" autosize minRows={2} {...form.getInputProps('note')} />
    </FormModal>
  );
}
