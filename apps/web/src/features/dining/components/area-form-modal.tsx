import { NumberInput, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type FloorArea, diningAreaSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { diningApi } from '../api/dining.api';

type AreaFormValues = { branchId: number; name: string; sortOrder: number };

interface AreaFormModalProps {
  branchId: number;
  area: FloorArea | null;
  onClose: () => void;
}

export function AreaFormModal({ branchId, area, onClose }: AreaFormModalProps) {
  const form = useForm<AreaFormValues>({
    initialValues: { branchId, name: area?.name ?? '', sortOrder: area?.sortOrder ?? 0 },
    validate: zod4Resolver(diningAreaSchema),
  });
  const save = useServiceFormMutation(form, {
    mutationFn: async (values: AreaFormValues) => {
      await diningApi.saveArea(values, area?.id);
    },
    successMessage: 'Đã lưu khu vực',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={area ? 'Sửa khu vực' : 'Thêm khu vực'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên khu vực" placeholder="Tầng 1, sân vườn..." data-autofocus {...form.getInputProps('name')} />
      <NumberInput label="Thứ tự hiển thị" min={0} {...form.getInputProps('sortOrder')} />
    </FormModal>
  );
}
