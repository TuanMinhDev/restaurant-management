import { Anchor, Select, SimpleGrid, Stack, Text, TextInput, Textarea } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import type { PublicBranch } from '@restaurant/shared';
import { IconCash, IconMotorbike, IconQrcode, IconShoppingBag } from '@tabler/icons-react';
import { ChoiceCards } from '@/components/ui/choice-cards';
import { Section } from '@/components/ui/section';
import { useAddresses } from '@/features/account/hooks/use-addresses';
import { BranchRescue } from '@/features/branches/components/branch-rescue';
import { SelectedBranch } from '@/features/branches/components/selected-branch';
import { getDeliveryTerms, getMapUrl } from '@/features/branches/lib/branch-status';
import type { CartLine } from '@/features/cart/lib/cart-items';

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
  lines: CartLine[];
  isLocked: boolean;
}

function SavedAddressSelect({ form }: Pick<CheckoutFieldsProps, 'form'>) {
  const { data: addresses = [] } = useAddresses();
  if (addresses.length === 0) return null;
  return (
    <Select
      size="md"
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

const ICON = { size: 26, stroke: 1.6 };

export function CheckoutFields({ form, branch, lines, isLocked }: CheckoutFieldsProps) {
  const hasBankAccount = canReceiveTransfer(branch);
  const { type } = form.values;
  const paymentMethod = hasBankAccount ? form.values.paymentMethod : 'CASH';
  return (
    <Stack>
      <Section title="Nhận nước">
        <Stack>
          <ChoiceCards
            label="Hình thức nhận nước"
            value={type}
            onChange={(value) => form.setFieldValue('type', value)}
            choices={[
              {
                value: 'DELIVERY',
                label: 'Giao tận nơi',
                description: 'Qua Grab hoặc Xanh SM',
                icon: <IconMotorbike {...ICON} />,
              },
              {
                value: 'PICKUP',
                label: 'Đến lấy',
                description: 'Không mất phí giao',
                icon: <IconShoppingBag {...ICON} />,
              },
            ]}
          />
          <SelectedBranch branch={branch} isDisabled={isLocked} />
          <BranchRescue branch={branch} lines={lines} />
          {type === 'PICKUP' ? (
            <Anchor href={getMapUrl(branch.address)} target="_blank" rel="noreferrer" size="sm" fw={600}>
              Xem đường tới {branch.name}
            </Anchor>
          ) : (
            <>
              <Text size="sm" c="gray.7">
                {getDeliveryTerms(branch)}
              </Text>
              <SavedAddressSelect form={form} />
              <TextInput
                size="md"
                label="Địa chỉ giao hàng"
                autoComplete="street-address"
                {...form.getInputProps('deliveryAddress')}
              />
            </>
          )}
        </Stack>
      </Section>
      <Section title="Người nhận">
        <Stack>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput size="md" label="Tên người nhận" autoComplete="name" {...form.getInputProps('customerName')} />
            <TextInput
              size="md"
              label="Số điện thoại"
              type="tel"
              autoComplete="tel"
              {...form.getInputProps('customerPhone')}
            />
          </SimpleGrid>
          <Textarea
            size="md"
            label="Ghi chú cho cả đơn"
            placeholder="Ví dụ: gọi trước khi giao"
            autosize
            minRows={2}
            {...form.getInputProps('note')}
          />
        </Stack>
      </Section>
      <Section title="Thanh toán">
        <ChoiceCards
          label="Thanh toán"
          value={paymentMethod}
          onChange={(value) => form.setFieldValue('paymentMethod', value)}
          choices={[
            {
              value: 'CASH',
              label: 'Tiền mặt',
              description: 'Trả khi nhận nước',
              icon: <IconCash {...ICON} />,
            },
            {
              value: 'BANK_TRANSFER',
              label: 'Chuyển khoản',
              description: hasBankAccount ? 'Quét mã QR sau khi đặt' : 'Chi nhánh này chưa nhận chuyển khoản',
              icon: <IconQrcode {...ICON} />,
              isDisabled: !hasBankAccount,
            },
          ]}
        />
      </Section>
    </Stack>
  );
}
