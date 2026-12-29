import { Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type PurchaseSuggestion, purchaseRequestSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { ItemLinesField } from '@/features/inventory/components/item-lines-field';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { type ItemLine, createItemLine } from '@/features/inventory/lib/lines';
import { purchaseApi } from '../api/purchasing.api';

type RequestFormValues = { warehouseId: number; neededOn: string; reason: string; items: ItemLine[] };

interface RequestFormModalProps {
  warehouseId: number;
  suggestions?: PurchaseSuggestion[];
  onClose: () => void;
}

export function RequestFormModal({ warehouseId, suggestions, onClose }: RequestFormModalProps) {
  const form = useForm<RequestFormValues>({
    initialValues: {
      warehouseId,
      neededOn: '',
      reason: suggestions ? 'Bổ sung hàng theo gợi ý' : '',
      items: suggestions?.map(({ item, suggestedQuantity }) => createItemLine(item.id, suggestedQuantity)) ?? [
        createItemLine(),
      ],
    },
    validate: zod4Resolver(purchaseRequestSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: purchaseApi.createRequest,
    successMessage: 'Đã gửi đề xuất mua hàng',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Đề xuất mua hàng"
      size="lg"
      submitLabel="Gửi duyệt"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <DateInput label="Cần trước ngày" {...form.getInputProps('neededOn')} />
      <Textarea label="Lý do" autosize {...form.getInputProps('reason')} />
      <ItemLinesField form={form} />
    </FormModal>
  );
}
