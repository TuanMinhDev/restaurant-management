import { SegmentedControl, type SegmentedControlProps } from '@mantine/core';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@restaurant/shared';

const options = PAYMENT_METHODS.map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }));

export const PaymentMethodControl = (props: Omit<SegmentedControlProps, 'data'>) => (
  <SegmentedControl fullWidth aria-label="Phương thức thanh toán" data={options} {...props} />
);
