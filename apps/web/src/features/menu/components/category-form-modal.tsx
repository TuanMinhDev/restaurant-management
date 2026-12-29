import { NumberInput, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Category, type CategoryInput, categorySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';

interface CategoryFormModalProps {
  category: Category | null;
  onClose: () => void;
}

export function CategoryFormModal({ category, onClose }: CategoryFormModalProps) {
  const form = useForm<CategoryInput>({
    initialValues: {
      name: category?.name ?? '',
      sortOrder: category?.sortOrder ?? 0,
      isActive: category?.isActive ?? true,
      isDrink: category?.isDrink ?? true,
    },
    validate: zod4Resolver(categorySchema),
  });
  const save = useFormMutation(form, {
    mutationFn: async (values: CategoryInput) => {
      if (category) await menuApi.updateCategory(category.id, values);
      else await menuApi.createCategory(values);
    },
    invalidateKeys: [menuKeys.all],
    successMessage: 'Đã lưu danh mục',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={category ? 'Sửa danh mục' : 'Thêm danh mục'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên danh mục" data-autofocus {...form.getInputProps('name')} />
      <NumberInput
        label="Thứ tự hiển thị"
        description="Số nhỏ hiện trước"
        min={0}
        allowDecimal={false}
        {...form.getInputProps('sortOrder')}
      />
      <Switch label="Hiện trên thực đơn" {...form.getInputProps('isActive', { type: 'checkbox' })} />
      <Switch
        label="Là đồ uống"
        description="Món trong danh mục này được tính vào thẻ tích cốc"
        {...form.getInputProps('isDrink', { type: 'checkbox' })}
      />
    </FormModal>
  );
}
