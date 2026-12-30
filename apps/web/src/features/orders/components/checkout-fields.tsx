import { Paper, Radio, SegmentedControl, Select, Stack, Text, TextInput, Textarea } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';
import { useAddresses } from '@/features/account/hooks/use-addresses';
import { BranchPicker } from './branch-picker';

export type CheckoutFormValues = {
  type: 'PICKUP' | 'DELIVERY';
  paymentMethod: 'CASH' | 'BANK_TRANSFER';
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  note: string;
};

interface CheckoutFieldsProps {
  form: UseFormReturnType<CheckoutFormValues>;
  branch: PublicBranch;
  isChangingBranch: boolean;
  onBranchChange: (branch: PublicBranch) => void;
}

function SavedAddressSelect({ form }: Pick<CheckoutFieldsProps, 'form'>) {
  const { data: addresses = [] } = useAddresses();
  if (addresses.length === 0) return null;
  return (
    <Select
      label="Địa chỉ đã lưu"
      placeholder="Chọn để điền nhanh"
      data={addresses.map(({ id, label, address }) => ({ value: String(id), label: `${label}: ${address}` }))}
      onChange={(value) => {
        const selected = addresses.find(({ id }) => String(id) === value);
        if (!selected) return;
        form.setValues({
          customerName: selected.recipientName,
          customerPhone: selected.phone,
          deliveryAddress: selected.address,
        });
      }}
    />
  );
}

export const canReceiveTransfer = ({ bankName, bankAccountNumber, bankAccountName }: PublicBranch) =>
  Boolean(bankName && bankAccountNumber && bankAccountName);

export function CheckoutFields({ form, branch, isChangingBranch, onBranchChange }: CheckoutFieldsProps) {
  const hasBankAccount = canReceiveTransfer(branch);
  const isPickup = form.values.type === 'PICKUP';
  return (
    <Stack>
      <Paper p="md">
        <Stack>
          <SegmentedControl
            fullWidth
            aria-label="Hình thức nhận nước"
            data={[
              { value: 'DELIVERY', label: 'Giao tận nơi' },
              { value: 'PICKUP', label: 'Đến lấy' },
            ]}
            {...form.getInputProps('type')}
          />
          <BranchPicker value={branch} isPickup={isPickup} isChanging={isChangingBranch} onChange={onBranchChange} />
          {!isPickup && (
            <>
              <Text size="sm" c="dimmed">
                Phí giao {formatCurrency(branch.deliveryFee)}
                {branch.freeDeliverySubtotal !== null && `, miễn phí từ ${formatCurrency(branch.freeDeliverySubtotal)}`}
              </Text>
              <SavedAddressSelect form={form} />
              <TextInput
                label="Địa chỉ giao hàng"
                autoComplete="street-address"
                {...form.getInputProps('deliveryAddress')}
              />
            </>
          )}
          <TextInput label="Tên người nhận" autoComplete="name" {...form.getInputProps('customerName')} />
          <TextInput label="Số điện thoại" type="tel" autoComplete="tel" {...form.getInputProps('customerPhone')} />
          <Textarea label="Ghi chú cho cửa hàng" autosize minRows={2} {...form.getInputProps('note')} />
        </Stack>
      </Paper>
      <Paper p="md">
        <Radio.Group label="Thanh toán" {...form.getInputProps('paymentMethod')}>
          <Stack gap="sm" mt="sm">
            <Radio value="CASH" label="Tiền mặt khi nhận hàng" />
            <Radio
              value="BANK_TRANSFER"
              label="Chuyển khoản"
              description={
                hasBankAccount ? 'Thông tin tài khoản hiện sau khi đặt' : 'Chi nhánh này chưa nhận chuyển khoản'
              }
              disabled={!hasBankAccount}
            />
          </Stack>
        </Radio.Group>
      </Paper>
    </Stack>
  );
}
