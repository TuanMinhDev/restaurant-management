import { Group, Select, SimpleGrid, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { INVENTORY_KIND_LABELS, type InventoryItem, type InventoryKind, inventoryItemSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { MoneyInput } from '@/components/ui/money-input';
import { QuantityInput } from '@/components/ui/quantity-input';
import { useSuppliers } from '@/features/purchasing/hooks/use-purchasing';
import { createUuid } from '@/lib/create-uuid';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { inventoryApi } from '../api/inventory.api';
import { useInventoryCategories } from '../hooks/use-inventory';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

type ItemFormValues = {
  code: string;
  name: string;
  categoryId: string | null;
  kind: InventoryKind;
  unit: string;
  referenceCost: number;
  tracksExpiry: boolean;
  defaultSupplierId: string | null;
  isActive: boolean;
  units: { key: string; name: string; factor: number }[];
};

const toFormValues = (item: InventoryItem | null): ItemFormValues => ({
  code: item?.code ?? '',
  name: item?.name ?? '',
  categoryId: item ? String(item.category.id) : null,
  kind: item?.kind ?? 'INGREDIENT',
  unit: item?.unit ?? 'g',
  referenceCost: item?.referenceCost ?? 0,
  tracksExpiry: item?.tracksExpiry ?? false,
  defaultSupplierId: item?.defaultSupplier ? String(item.defaultSupplier.id) : null,
  isActive: item?.isActive ?? true,
  units: item?.units.map((unit) => ({ ...unit, key: unit.name })) ?? [],
});

interface ItemFormModalProps {
  item: InventoryItem | null;
  onClose: () => void;
}

export function ItemFormModal({ item, onClose }: ItemFormModalProps) {
  const { data: categories = [] } = useInventoryCategories();
  const { data: suppliers = [] } = useSuppliers();
  const form = useForm<ItemFormValues>({
    initialValues: toFormValues(item),
    validate: zod4Resolver(inventoryItemSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: ItemFormValues) => inventoryApi.saveItem(item?.id ?? null, values),
    successMessage: 'Đã lưu mặt hàng',
    onSuccess: onClose,
  });
  const { unit } = form.values;
  return (
    <FormModal
      title={item ? 'Sửa mặt hàng' : 'Thêm mặt hàng'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Tên hàng" {...form.getInputProps('name')} />
        <TextInput label="Mã hàng" placeholder="THIT-BO" {...form.getInputProps('code')} />
        <Select label="Nhóm hàng" searchable data={toOptions(categories)} {...form.getInputProps('categoryId')} />
        <Select
          label="Loại hàng"
          allowDeselect={false}
          data={labelsToOptions(INVENTORY_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
        <TextInput
          label="Đơn vị gốc"
          description="Đơn vị nhỏ nhất dùng trong công thức"
          {...form.getInputProps('unit')}
        />
        <MoneyInput
          label="Giá tham khảo"
          description={`Cho 1 ${unit || 'đơn vị'}, tự cập nhật khi nhập hàng`}
          allowDecimal
          decimalScale={4}
          {...form.getInputProps('referenceCost')}
        />
        <Select
          label="Nhà cung cấp mặc định"
          clearable
          searchable
          data={toOptions(suppliers.filter(({ isActive }) => isActive))}
          {...form.getInputProps('defaultSupplierId')}
        />
      </SimpleGrid>
      <LineEditor
        label="Đơn vị quy đổi"
        lines={form.values.units}
        addLabel="Thêm đơn vị"
        onAdd={() => form.insertListItem('units', { key: createUuid(), name: '', factor: 1000 })}
        onRemove={(index) => form.removeListItem('units', index)}
      >
        {(_, index) => (
          <SimpleGrid cols={2}>
            <TextInput
              aria-label={`Tên đơn vị ${index + 1}`}
              placeholder="kg, thùng"
              {...form.getInputProps(`units.${index}.name`)}
            />
            <QuantityInput
              aria-label={`Quy đổi ${index + 1}`}
              prefix="= "
              suffix={` ${unit}`}
              {...form.getInputProps(`units.${index}.factor`)}
            />
          </SimpleGrid>
        )}
      </LineEditor>
      <Group>
        <Switch label="Theo dõi hạn sử dụng" {...form.getInputProps('tracksExpiry', { type: 'checkbox' })} />
        <Switch label="Đang sử dụng" {...form.getInputProps('isActive', { type: 'checkbox' })} />
      </Group>
    </FormModal>
  );
}
