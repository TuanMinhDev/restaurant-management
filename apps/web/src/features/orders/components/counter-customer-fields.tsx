import { Collapse, Stack, TextInput, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { CustomerLookup } from '@restaurant/shared';
import { CustomerPhoneField } from '@/features/customers/components/customer-phone-field';
import { PointsField } from '@/features/promotions/components/points-field';
import { VoucherField } from '@/features/promotions/components/voucher-field';
import type { Benefits } from '@/features/promotions/hooks/use-benefits';

export interface CounterCustomer {
  name: string;
  phone: string;
  address: string;
}

interface CounterCustomerFieldsProps {
  value: CounterCustomer;
  isDelivery: boolean;
  customer: CustomerLookup | null | undefined;
  benefits: Benefits;
  errors: Record<string, string>;
  onChange: (value: CounterCustomer) => void;
}

export function CounterCustomerFields(props: CounterCustomerFieldsProps) {
  const { value, isDelivery, customer, benefits, errors, onChange } = props;
  const [isOpen, { toggle }] = useDisclosure();
  const isExpanded = isDelivery || isOpen;
  return (
    <div>
      {!isDelivery && (
        <UnstyledButton c="brand.7" fz="sm" fw={600} onClick={toggle} aria-expanded={isOpen}>
          {isOpen ? 'Ẩn thông tin khách và ưu đãi' : 'Thêm khách, tích điểm, mã giảm giá'}
        </UnstyledButton>
      )}
      <Collapse expanded={isExpanded}>
        <Stack gap="sm" mt={isDelivery ? 0 : 'sm'}>
          <CustomerPhoneField
            value={value.phone}
            error={errors.customerPhone}
            onChange={(phone) => onChange({ ...value, phone })}
          />
          {!customer && (
            <TextInput
              label="Tên khách"
              placeholder="Khách tại quầy"
              value={value.name}
              error={errors.customerName}
              onChange={(event) => onChange({ ...value, name: event.currentTarget.value })}
            />
          )}
          {isDelivery && (
            <TextInput
              label="Địa chỉ giao hàng"
              value={value.address}
              error={errors.deliveryAddress}
              onChange={(event) => onChange({ ...value, address: event.currentTarget.value })}
            />
          )}
          <VoucherField benefits={benefits} />
          <PointsField benefits={benefits} balance={customer?.points ?? 0} />
        </Stack>
      </Collapse>
    </div>
  );
}
