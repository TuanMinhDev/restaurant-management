import { NumberInput, SimpleGrid, Switch, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type Supplier, supplierSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { supplierApi } from '../api/purchasing.api';

const toFormValues = (supplier: Supplier | null) => ({
  code: supplier?.code ?? '',
  name: supplier?.name ?? '',
  contactName: supplier?.contactName ?? '',
  phone: supplier?.phone ?? '',
  email: supplier?.email ?? '',
  address: supplier?.address ?? '',
  taxCode: supplier?.taxCode ?? '',
  paymentTermDays: supplier?.paymentTermDays ?? 0,
  note: supplier?.note ?? '',
  isActive: supplier?.isActive ?? true,
});

interface SupplierFormModalProps {
  supplier: Supplier | null;
  onClose: () => void;
}

export function SupplierFormModal({ supplier, onClose }: SupplierFormModalProps) {
  const form = useForm({ initialValues: toFormValues(supplier), validate: zod4Resolver(supplierSchema) });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: ReturnType<typeof toFormValues>) => supplierApi.save(supplier?.id ?? null, values),
    successMessage: 'Đã lưu nhà cung cấp',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={supplier ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Tên" {...form.getInputProps('name')} />
        <TextInput label="Mã" placeholder="NCC-THIT" {...form.getInputProps('code')} />
        <TextInput label="Người liên hệ" {...form.getInputProps('contactName')} />
        <TextInput label="Số điện thoại" type="tel" {...form.getInputProps('phone')} />
        <TextInput label="Email" type="email" {...form.getInputProps('email')} />
        <TextInput label="Mã số thuế" {...form.getInputProps('taxCode')} />
        <TextInput label="Địa chỉ" {...form.getInputProps('address')} />
        <NumberInput
          label="Hạn thanh toán"
          suffix=" ngày"
          min={0}
          allowDecimal={false}
          {...form.getInputProps('paymentTermDays')}
        />
      </SimpleGrid>
      <Textarea label="Điều kiện, ghi chú" autosize {...form.getInputProps('note')} />
      <Switch label="Đang hợp tác" {...form.getInputProps('isActive', { type: 'checkbox' })} />
    </FormModal>
  );
}
