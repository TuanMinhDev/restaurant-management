import { Select, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { stocktakeSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { toOptions } from '@/lib/to-options';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryCategories, useWarehousePeople } from '../hooks/use-inventory';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

type StocktakeFormValues = { warehouseId: number; categoryId: string | null; assigneeId: string | null; note: string };

interface StocktakeFormModalProps {
  warehouseId: number;
  onClose: () => void;
}

export function StocktakeFormModal({ warehouseId, onClose }: StocktakeFormModalProps) {
  const { data: user } = useCurrentUser();
  const { data: people = [] } = useWarehousePeople(warehouseId);
  const { data: categories = [] } = useInventoryCategories();
  const form = useForm<StocktakeFormValues>({
    initialValues: { warehouseId, categoryId: null, assigneeId: user ? String(user.id) : null, note: '' },
    validate: zod4Resolver(stocktakeSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: stockDocumentApi.createStocktake,
    successMessage: 'Đã mở đợt kiểm kê',
    onSuccess: onClose,
  });
  const candidates = user
    ? [{ id: user.id, name: user.fullName }, ...people.filter(({ id }) => id !== user.id)]
    : people;
  return (
    <FormModal
      title="Mở đợt kiểm kê"
      submitLabel="Mở đợt"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <Select
        label="Nhóm hàng"
        description="Để trống để kiểm toàn bộ kho"
        clearable
        data={toOptions(categories)}
        {...form.getInputProps('categoryId')}
      />
      <Select
        label="Người đếm"
        description="Người đếm không nhìn thấy số trên hệ thống"
        data={toOptions(candidates)}
        {...form.getInputProps('assigneeId')}
      />
      <TextInput label="Ghi chú" {...form.getInputProps('note')} />
    </FormModal>
  );
}
