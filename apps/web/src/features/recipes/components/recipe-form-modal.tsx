import { NumberInput, Select, SimpleGrid, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type RecipeDetail, recipeSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { QuantityInput } from '@/components/ui/quantity-input';
import { SummaryRow } from '@/components/ui/summary-row';
import { ItemSelect } from '@/features/inventory/components/item-select';
import { useItemOptions } from '@/features/inventory/hooks/use-inventory';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { findItem } from '@/features/inventory/lib/items';
import { createUuid } from '@/lib/create-uuid';
import { recipeApi } from '../api/recipe.api';

type RecipeFormValues = {
  note: string;
  items: { key: string; itemId: string | null; optionName: string | null; quantity: number; wastePercent: number }[];
};

const createLine = () => ({ key: createUuid(), itemId: null, optionName: null, quantity: 0, wastePercent: 0 });

const toFormValues = ({ versions }: RecipeDetail): RecipeFormValues => ({
  note: '',
  items: versions
    .find(({ isCurrent }) => isCurrent)
    ?.items.map(({ item, optionName, quantity, wastePercent }) => ({
      key: createUuid(),
      itemId: String(item.id),
      optionName,
      quantity,
      wastePercent,
    })) ?? [createLine()],
});

interface RecipeFormModalProps {
  recipe: RecipeDetail;
  onClose: () => void;
}

export function RecipeFormModal({ recipe, onClose }: RecipeFormModalProps) {
  const { data: items = [] } = useItemOptions();
  const form = useForm<RecipeFormValues>({ initialValues: toFormValues(recipe), validate: zod4Resolver(recipeSchema) });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: RecipeFormValues) => recipeApi.save(recipe.productId, values),
    successMessage: 'Đã lưu công thức',
    onSuccess: onClose,
  });
  const estimatedCost = form.values.items
    .filter(({ optionName }) => !optionName)
    .reduce((sum, { itemId, quantity, wastePercent }) => {
      const gross = (quantity || 0) / (1 - Math.min(wastePercent || 0, 90) / 100);
      return sum + Math.round(gross * (findItem(items, itemId)?.referenceCost ?? 0));
    }, 0);
  return (
    <FormModal
      title={`Công thức ${recipe.productName}`}
      size="xl"
      submitLabel="Lưu phiên bản mới"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Lý do thay đổi" placeholder="Giảm lượng đường, đổi loại trà" {...form.getInputProps('note')} />
      <LineEditor
        label="Nguyên liệu cho một phần"
        lines={form.values.items}
        addLabel="Thêm nguyên liệu"
        error={form.errors.items}
        onAdd={() => form.insertListItem('items', createLine())}
        onRemove={(index) => form.removeListItem('items', index)}
      >
        {({ itemId }, index) => (
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs">
            <ItemSelect label="Nguyên liệu" {...form.getInputProps(`items.${index}.itemId`)} />
            <QuantityInput
              label="Định lượng"
              suffix={` ${findItem(items, itemId)?.unit ?? ''}`}
              {...form.getInputProps(`items.${index}.quantity`)}
            />
            <NumberInput
              label="Hao hụt"
              suffix="%"
              min={0}
              max={90}
              hideControls
              {...form.getInputProps(`items.${index}.wastePercent`)}
            />
            <Select
              label="Chỉ khi chọn"
              placeholder="Luôn dùng"
              clearable
              data={recipe.optionNames}
              {...form.getInputProps(`items.${index}.optionName`)}
            />
          </SimpleGrid>
        )}
      </LineEditor>
      <SummaryRow label="Giá vốn ước tính theo giá tham khảo" amount={estimatedCost} isTotal />
    </FormModal>
  );
}
