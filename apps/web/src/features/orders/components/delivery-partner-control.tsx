import { SegmentedControl, type SegmentedControlProps } from '@mantine/core';
import { DELIVERY_PARTNERS, DELIVERY_PARTNER_LABELS } from '@restaurant/shared';

const options = DELIVERY_PARTNERS.map((value) => ({ value, label: DELIVERY_PARTNER_LABELS[value] }));

export const DeliveryPartnerControl = (props: Omit<SegmentedControlProps, 'data'>) => (
  <SegmentedControl aria-label="Bên giao hàng" data={options} {...props} />
);
