import { Text } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type BranchProduct, formatCurrency } from '@restaurant/shared';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';

interface BranchPriceModalProps {
  branchId: number;
  product: BranchProduct;
  onClose: () => void;
}

export function BranchPriceModal({ branchId, product, onClose }: BranchPriceModalProps) {
  const form = useForm<{ price: number | string }>({ initialValues: { price: product.branchPrice ?? '' } });
  const save = useFormMutation(form, {
    mutationFn: ({ price }: { price: number | string }) =>
      menuApi.setBranchPrice(branchId, product.productId, price === '' ? null : Number(price)),
    invalidateKeys: [menuKeys.all],
    successMessage: 'Đã lưu giá',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={product.name}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <Text size="sm">Giá chung: {formatCurrency(product.basePrice)}</Text>
      <MoneyInput
        label="Giá riêng tại chi nhánh"
        description="Bỏ trống để dùng giá chung"
        data-autofocus
        {...form.getInputProps('price')}
      />
    </FormModal>
  );
}
