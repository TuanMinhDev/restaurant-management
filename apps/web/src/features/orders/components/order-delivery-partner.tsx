import { Group, Text } from '@mantine/core';
import {
  DELIVERY_PARTNER_LABELS,
  type DeliveryPartner,
  type OrderDetail,
  PERMISSIONS,
  isOrderClosed,
} from '@restaurant/shared';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useSetDeliveryPartner } from '../hooks/use-order-actions';
import { DeliveryPartnerControl } from './delivery-partner-control';

export function OrderDeliveryPartner({ order }: { order: OrderDetail }) {
  const { can } = usePermissions();
  const update = useSetDeliveryPartner(order.id);
  const { type, status, deliveryPartner } = order;
  if (type !== 'DELIVERY') return null;
  const isEditable = !isOrderClosed(status) && can(PERMISSIONS.ORDER_UPDATE);
  return (
    <Group gap="sm">
      <Text size="sm" fw={600}>
        Bên giao
      </Text>
      {isEditable ? (
        <DeliveryPartnerControl
          value={deliveryPartner ?? ''}
          disabled={update.isPending}
          onChange={(value) => update.mutate(value as DeliveryPartner)}
        />
      ) : (
        <Text size="sm">{deliveryPartner ? DELIVERY_PARTNER_LABELS[deliveryPartner] : 'Chưa chọn'}</Text>
      )}
    </Group>
  );
}
