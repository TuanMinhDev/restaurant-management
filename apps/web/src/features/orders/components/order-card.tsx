import { Group, Text } from '@mantine/core';
import { type OrderSummary, formatCurrency } from '@restaurant/shared';
import { IconChevronRight } from '@tabler/icons-react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { ProductImage } from '@/features/menu/components/product-image';
import { formatDateTime } from '@/lib/format-date';
import { OrderStatusBadge } from './order-badges';
import classes from './order-card.module.css';

const TYPE_LABELS: Partial<Record<OrderSummary['type'], string>> = { DELIVERY: 'Giao tận nơi', PICKUP: 'Đến lấy' };
const NO_IMAGE = [null];

export function OrderCard({ order }: { order: OrderSummary }) {
  const pictures = order.imageUrls.length > 0 ? order.imageUrls : NO_IMAGE;
  return (
    <Link href={ROUTES.order(order.id)} className={classes.card}>
      <span className={classes.pictures}>
        {pictures.map((imageUrl, index) => (
          <span key={imageUrl ?? index} className={classes.picture}>
            <ProductImage imageUrl={imageUrl} size={72} />
          </span>
        ))}
      </span>
      <span className={classes.body}>
        <Group component="span" gap="xs" wrap="nowrap" justify="space-between">
          <Text component="span" fw={700}>
            Đơn {order.code}
          </Text>
          <OrderStatusBadge status={order.status} />
        </Group>
        <Text component="span" size="sm" lineClamp={2} display="block" mt={4}>
          {order.itemsPreview}
        </Text>
        <Text component="span" size="xs" c="dimmed" display="block" mt={6}>
          {formatDateTime(order.createdAt)} · {order.branch.name}
          {TYPE_LABELS[order.type] && ` · ${TYPE_LABELS[order.type]}`}
        </Text>
      </span>
      <span className={classes.total}>
        <Text component="span" ff="heading" fw={700} fz={18} c="brand.7">
          {formatCurrency(order.total)}
        </Text>
        <Text component="span" size="xs" c="dimmed">
          {order.itemCount} món
        </Text>
        <IconChevronRight size={18} className={classes.arrow} />
      </span>
    </Link>
  );
}
