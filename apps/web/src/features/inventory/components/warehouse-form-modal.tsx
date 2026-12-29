import { MultiSelect, Select, SimpleGrid, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Warehouse, warehouseSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useBranches } from '@/features/branches/hooks/use-branches';
import { useEmployees } from '@/features/employees/hooks/use-employees';
import { toOptions } from '@/lib/to-options';
import { inventoryApi } from '../api/inventory.api';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

type WarehouseFormValues = {
  code: string;
  name: string;
  branchId: string | null;
  isSalesDefault: boolean;
  isActive: boolean;
  keeperIds: string[];
};

interface WarehouseFormModalProps {
  warehouse: Warehouse | null;
  onClose: () => void;
}

const EMPLOYEE_QUERY = { pageSize: 100 };

export function WarehouseFormModal({ warehouse, onClose }: WarehouseFormModalProps) {
  const { data: branches = [] } = useBranches();
  const { data: employees } = useEmployees(EMPLOYEE_QUERY);
  const form = useForm<WarehouseFormValues>({
    initialValues: {
      code: warehouse?.code ?? '',
      name: warehouse?.name ?? '',
      branchId: warehouse?.branch ? String(warehouse.branch.id) : null,
      isSalesDefault: warehouse?.isSalesDefault ?? false,
      isActive: warehouse?.isActive ?? true,
      keeperIds: warehouse?.keepers.map(({ id }) => String(id)) ?? [],
    },
    validate: zod4Resolver(warehouseSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: WarehouseFormValues) => inventoryApi.saveWarehouse(warehouse?.id ?? null, values),
    successMessage: 'Đã lưu kho',
    onSuccess: onClose,
  });
  const people = [
    ...(employees?.items.map(({ id, fullName }) => ({ id, name: fullName })) ?? []),
    ...(warehouse?.keepers ?? []),
  ];
  return (
    <FormModal
      title={warehouse ? 'Sửa kho' : 'Thêm kho'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={2}>
        <TextInput label="Tên kho" {...form.getInputProps('name')} />
        <TextInput label="Mã kho" {...form.getInputProps('code')} />
      </SimpleGrid>
      <Select
        label="Chi nhánh"
        description="Để trống nếu là kho tổng"
        clearable
        data={toOptions(branches)}
        {...form.getInputProps('branchId')}
      />
      <MultiSelect
        label="Người phụ trách thêm"
        description="Người của chi nhánh đã tự có quyền với kho chi nhánh"
        searchable
        data={toOptions([...new Map(people.map((person) => [person.id, person])).values()])}
        {...form.getInputProps('keeperIds')}
      />
      <Switch
        label="Trừ nguyên liệu ở kho này khi pha chế bắt đầu làm"
        error={form.errors.isSalesDefault}
        {...form.getInputProps('isSalesDefault', { type: 'checkbox' })}
      />
      <Switch label="Đang sử dụng" {...form.getInputProps('isActive', { type: 'checkbox' })} />
    </FormModal>
  );
}
