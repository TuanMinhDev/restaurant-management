import { Select, SimpleGrid, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { stockTransferSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { toOptions } from '@/lib/to-options';
import { stockDocumentApi } from '../api/inventory.api';
import { useWarehouses } from '../hooks/use-inventory';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';
import { type ItemLine, createItemLine } from '../lib/lines';
import { ItemLinesField } from './item-lines-field';

type TransferFormValues = {
  fromWarehouseId: string | null;
  toWarehouseId: string | null;
  reason: string;
  items: ItemLine[];
};

interface TransferFormModalProps {
  warehouseId: number;
  onClose: () => void;
}

export function TransferFormModal({ warehouseId, onClose }: TransferFormModalProps) {
  const { data: warehouses = [] } = useWarehouses(true);
  const options = toOptions(warehouses.filter(({ isActive }) => isActive));
  const form = useForm<TransferFormValues>({
    initialValues: { fromWarehouseId: null, toWarehouseId: String(warehouseId), reason: '', items: [createItemLine()] },
    validate: zod4Resolver(stockTransferSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: stockDocumentApi.createTransfer,
    successMessage: 'Đã gửi yêu cầu chuyển kho',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Yêu cầu chuyển kho"
      size="lg"
      submitLabel="Gửi yêu cầu"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select label="Kho xuất" data={options} {...form.getInputProps('fromWarehouseId')} />
        <Select label="Kho nhận" data={options} {...form.getInputProps('toWarehouseId')} />
      </SimpleGrid>
      <Textarea label="Lý do" autosize {...form.getInputProps('reason')} />
      <ItemLinesField form={form} />
    </FormModal>
  );
}
