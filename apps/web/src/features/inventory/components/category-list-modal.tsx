import { Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Reference, inventoryCategorySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { inventoryApi } from '../api/inventory.api';
import { useInventoryCategories } from '../hooks/use-inventory';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

function CategoryRow({ category }: { category: Reference | null }) {
  const form = useForm({
    initialValues: { name: category?.name ?? '' },
    validate: zod4Resolver(inventoryCategorySchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: { name: string }) => inventoryApi.saveCategory(category?.id ?? null, values),
    successMessage: 'Đã lưu nhóm hàng',
    onSuccess: ({ name }) => {
      form.setInitialValues({ name: category ? name : '' });
      form.reset();
    },
  });
  return (
    <form onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <TextInput
          flex={1}
          aria-label={category ? `Tên nhóm ${category.name}` : 'Tên nhóm mới'}
          placeholder="Thêm nhóm hàng"
          {...form.getInputProps('name')}
        />
        <Button
          type="submit"
          variant={category ? 'default' : 'filled'}
          disabled={!form.isDirty()}
          loading={save.isPending}
        >
          {category ? 'Lưu' : 'Thêm'}
        </Button>
      </Group>
    </form>
  );
}

export function CategoryListModal({ onClose }: { onClose: () => void }) {
  const { data: categories = [] } = useInventoryCategories();
  return (
    <Modal opened onClose={onClose} title="Nhóm hàng">
      <Stack gap="xs">
        {categories.map((category) => (
          <CategoryRow key={category.id} category={category} />
        ))}
        <CategoryRow category={null} />
      </Stack>
    </Modal>
  );
}
