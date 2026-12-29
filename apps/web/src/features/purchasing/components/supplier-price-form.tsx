import { Button, Paper, Select, SimpleGrid } from '@mantine/core';
import { useForm } from '@mantine/form';
import { supplierItemSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { MoneyInput } from '@/components/ui/money-input';
import { ItemSelect } from '@/features/inventory/components/item-select';
import { useItemOptions } from '@/features/inventory/hooks/use-inventory';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { findItem, getLargestUnit, getUnitNames } from '@/features/inventory/lib/items';
import { supplierApi } from '../api/purchasing.api';

type PriceFormValues = { itemId: string | null; unitName: string; price: number };

const INITIAL_VALUES: PriceFormValues = { itemId: null, unitName: '', price: 0 };

export function SupplierPriceForm({ supplierId }: { supplierId: number }) {
  const { data: items = [] } = useItemOptions();
  const form = useForm<PriceFormValues>({ initialValues: INITIAL_VALUES, validate: zod4Resolver(supplierItemSchema) });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: PriceFormValues) => supplierApi.savePrice(supplierId, values),
    successMessage: 'Đã lưu báo giá',
    onSuccess: form.reset,
  });
  const chooseItem = (itemId: string | null) =>
    form.setValues({ itemId, unitName: getLargestUnit(findItem(items, itemId)) });
  return (
    <Paper p="sm">
      <form onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
        <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="xs">
          <ItemSelect label="Mặt hàng" {...form.getInputProps('itemId')} onChange={chooseItem} />
          <Select
            label="Đơn vị"
            allowDeselect={false}
            data={getUnitNames(findItem(items, form.values.itemId))}
            {...form.getInputProps('unitName')}
          />
          <MoneyInput label="Giá" {...form.getInputProps('price')} />
          <Button type="submit" variant="light" mt={{ sm: 24 }} loading={save.isPending}>
            Lưu báo giá
          </Button>
        </SimpleGrid>
      </form>
    </Paper>
  );
}
