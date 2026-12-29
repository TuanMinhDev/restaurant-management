'use client';

import { Box, Button, Stack, Text } from '@mantine/core';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/empty-state';
import { ProductImage } from '@/features/menu/components/product-image';
import { SummaryRow } from '@/components/ui/summary-row';
import { StampHint } from '@/features/promotions/components/stamp-hint';
import { ROUTES } from '@/config/routes';
import { useCartStore } from '@/stores/cart.store';
import { useCart } from '../hooks/use-cart';
import { CartLineList } from './cart-line-list';
import { DeliveryGoal } from './delivery-goal';

export function CartSummary({ onCheckout }: { onCheckout?: () => void }) {
  const { lines, subtotal, hasProblem, branch, setQuantity } = useCart();
  const fulfilment = useCartStore((state) => state.fulfilment);
  if (lines.length === 0) {
    return (
      <EmptyState
        title="Giỏ hàng trống"
        description="Chọn món trong thực đơn để thêm vào đây."
        picture={
          <Box
            w={120}
            h={120}
            style={{ overflow: 'hidden', borderRadius: '50%', background: 'var(--app-photo-background)' }}
          >
            <ProductImage name="Trà đào" imageUrl={null} />
          </Box>
        }
      />
    );
  }
  const isClosed = !branch?.isOpen || !branch.isAcceptingOrders;
  const isBelowMinimum = fulfilment === 'DELIVERY' && subtotal < (branch?.minDeliverySubtotal ?? 0);
  const isDisabled = hasProblem || isClosed || isBelowMinimum;
  return (
    <Stack gap="sm">
      <CartLineList lines={lines} onQuantityChange={setQuantity} />
      <SummaryRow label="Tạm tính" amount={subtotal} isTotal />
      <StampHint />
      {branch && fulfilment === 'DELIVERY' && <DeliveryGoal rules={branch} subtotal={subtotal} />}
      {hasProblem && (
        <Text size="xs" c="red.8">
          Hãy bỏ những món báo đỏ để tiếp tục.
        </Text>
      )}
      {isClosed && (
        <Text size="xs" c="red.8">
          Chi nhánh hiện chưa nhận đơn.
        </Text>
      )}
      {isDisabled ? (
        <Button size="md" disabled>
          Đặt hàng
        </Button>
      ) : (
        <Button size="md" component={Link} href={ROUTES.checkout} onClick={onCheckout}>
          Đặt hàng
        </Button>
      )}
    </Stack>
  );
}
