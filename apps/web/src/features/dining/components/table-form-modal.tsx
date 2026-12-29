import { NumberInput, Select, SimpleGrid, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type FloorArea, type FloorTable, diningTableSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { toOptions } from '@/lib/to-options';
import { diningApi } from '../api/dining.api';

type TableFormValues = { areaId: string; name: string; seats: number; isActive: boolean };

interface TableFormModalProps {
  areas: FloorArea[];
  areaId: number;
  table: FloorTable | null;
  onClose: () => void;
}

export function TableFormModal({ areas, areaId, table, onClose }: TableFormModalProps) {
  const form = useForm<TableFormValues>({
    initialValues: {
      areaId: String(areaId),
      name: table?.name ?? '',
      seats: table?.seats ?? 4,
      isActive: table?.isActive ?? true,
    },
    validate: zod4Resolver(diningTableSchema),
  });
  const save = useServiceFormMutation(form, {
    mutationFn: async (values: TableFormValues) => {
      await diningApi.saveTable(values, table?.id);
    },
    successMessage: 'Đã lưu bàn',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={table ? `Sửa bàn ${table.name}` : 'Thêm bàn'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={2}>
        <TextInput label="Tên bàn" placeholder="T1" data-autofocus {...form.getInputProps('name')} />
        <NumberInput label="Số ghế" min={1} max={100} {...form.getInputProps('seats')} />
      </SimpleGrid>
      <Select label="Khu vực" allowDeselect={false} data={toOptions(areas)} {...form.getInputProps('areaId')} />
      <Switch label="Đang dùng" {...form.getInputProps('isActive', { type: 'checkbox' })} />
    </FormModal>
  );
}
