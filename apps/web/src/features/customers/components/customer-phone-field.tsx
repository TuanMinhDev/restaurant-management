import { TextInput, type TextInputProps } from '@mantine/core';
import { TIER_RULES } from '@restaurant/shared';
import { useCustomerLookup } from '../hooks/use-customers';

interface CustomerPhoneFieldProps extends Pick<TextInputProps, 'error'> {
  value: string;
  onChange: (phone: string) => void;
}

export function CustomerPhoneField({ value, onChange, error }: CustomerPhoneFieldProps) {
  const { data: customer } = useCustomerLookup(value);
  const description = customer
    ? `${customer.name}, hạng ${TIER_RULES[customer.tier].label}, ${customer.points} điểm`
    : customer === null
      ? 'Số này chưa có tài khoản'
      : 'Nhập để tích điểm cho khách';
  return (
    <TextInput
      label="Số điện thoại khách"
      type="tel"
      description={description}
      value={value}
      error={error}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}
