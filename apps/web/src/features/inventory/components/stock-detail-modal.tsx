import { Divider, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  PERMISSIONS,
  type StockLevel,
  type StockLevelInput,
  type StockLot,
  formatCurrency,
  formatQuantity,
  stockLevelSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DetailField } from '@/components/ui/detail-field';
import { FormModal } from '@/components/ui/form-modal';
import { QuantityInput } from '@/components/ui/quantity-input';
import { QueryState } from '@/components/ui/query-state';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { stockApi } from '../api/inventory.api';
import { useStockLots } from '../hooks/use-inventory';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

const lotColumns: Column<StockLot>[] = [
  { header: 'Lô', render: ({ code }) => code ?? 'Không ghi lô' },
  { header: 'Hạn dùng', render: ({ expiresOn }) => (expiresOn ? formatDay(expiresOn) : '-') },
  { header: 'Nhập lúc', render: ({ receivedAt }) => formatDateTime(receivedAt) },
  { header: 'Còn lại', align: 'right', render: ({ quantity }) => formatQuantity(quantity) },
];

interface StockDetailModalProps {
  warehouseId: number;
  level: StockLevel;
  onClose: () => void;
}

export function StockDetailModal({ warehouseId, level, onClose }: StockDetailModalProps) {
  const { item, averageCost } = level;
  const canManage = usePermissions().can(PERMISSIONS.INVENTORY_MANAGE);
  const lots = useStockLots(warehouseId, item.id);
  const form = useForm<StockLevelInput>({
    initialValues: { minQuantity: level.minQuantity, maxQuantity: level.maxQuantity, location: level.location ?? '' },
    validate: zod4Resolver(stockLevelSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: StockLevelInput) => stockApi.updateLevel(warehouseId, item.id, values),
    successMessage: 'Đã lưu định mức',
    onSuccess: onClose,
  });
  const suffix = ` ${item.unit}`;
  return (
    <FormModal
      title={item.name}
      size="lg"
      submitLabel="Lưu định mức"
      canSubmit={canManage}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <DetailField label="Tồn thực tế" value={formatQuantity(level.quantity, item.unit)} />
        <DetailField label="Giữ cho đơn" value={formatQuantity(level.reserved, item.unit)} />
        <DetailField label="Đang về" value={formatQuantity(level.incoming, item.unit)} />
        <DetailField label="Giá vốn bình quân" value={`${formatCurrency(averageCost)}/${item.unit}`} />
      </SimpleGrid>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <QuantityInput label="Tối thiểu" suffix={suffix} disabled={!canManage} {...form.getInputProps('minQuantity')} />
        <QuantityInput label="Tối đa" suffix={suffix} disabled={!canManage} {...form.getInputProps('maxQuantity')} />
        <TextInput label="Vị trí để hàng" disabled={!canManage} {...form.getInputProps('location')} />
      </SimpleGrid>
      <Divider />
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Lô hàng còn trong kho
        </Text>
        <QueryState query={lots}>
          {(rows) => (
            <DataRows
              rows={rows}
              columns={lotColumns}
              getRowId={({ id }) => id}
              emptyText="Không còn lô nào"
              minWidth={480}
            />
          )}
        </QueryState>
      </Stack>
    </FormModal>
  );
}
