import { Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CustomerAddress, type CustomerAddressInput, customerAddressSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { addressApi } from '../api/address.api';
import { addressKeys } from '../api/address.keys';

interface AddressFormModalProps {
  address: CustomerAddress | null;
  onClose: () => void;
}

export function AddressFormModal({ address, onClose }: AddressFormModalProps) {
  const form = useForm<CustomerAddressInput>({
    initialValues: {
      label: address?.label ?? '',
      recipientName: address?.recipientName ?? '',
      phone: address?.phone ?? '',
      address: address?.address ?? '',
      isDefault: address?.isDefault ?? false,
    },
    validate: zod4Resolver(customerAddressSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: (values: CustomerAddressInput) =>
      address ? addressApi.update(address.id, values) : addressApi.create(values),
    invalidateKeys: [addressKeys.all],
    successMessage: 'Đã lưu địa chỉ',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={address ? 'Sửa địa chỉ' : 'Thêm địa chỉ'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên gợi nhớ" placeholder="Nhà, Công ty" {...form.getInputProps('label')} />
      <TextInput label="Tên người nhận" {...form.getInputProps('recipientName')} />
      <TextInput label="Số điện thoại" type="tel" {...form.getInputProps('phone')} />
      <TextInput label="Địa chỉ" {...form.getInputProps('address')} />
      <Switch label="Đặt làm mặc định" {...form.getInputProps('isDefault', { type: 'checkbox' })} />
    </FormModal>
  );
}
