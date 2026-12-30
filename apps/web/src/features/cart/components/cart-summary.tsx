'use client';

import { Button, Stack } from '@mantine/core';
import Link from 'next/link';
import { Mascot } from '@/components/brand/mascot';
import { EmptyState } from '@/components/ui/empty-state';
import { SummaryRow } from '@/components/ui/summary-row';
import { BranchRescue } from '@/features/branches/components/branch-rescue';
import { StampHint } from '@/features/promotions/components/stamp-hint';
import { ROUTES } from '@/config/routes';
import { useCartStore } from '@/stores/cart.store';
import { useCart } from '../hooks/use-cart';
import { CartLineList } from './cart-line-list';
import { DeliveryGoal } from './delivery-goal';

export function CartSummary({ onCheckout }: { onCheckout?: () => void }) {
  const { lines, subtotal, hasProblem, branch, setQuantity, setNote } = useCart();
  const fulfilment = useCartStore((state) => state.fulfilment);
  if (lines.length === 0) {
    return (
      <EmptyState
        title="Giỏ hàng trống"
        description="Chọn món trong thực đơn để thêm vào đây."
        picture={<Mascot size={110} />}
      />
    );
  }
  const isClosed = !branch?.isOpen || !branch.isAcceptingOrders;
  const isBelowMinimum = fulfilment === 'DELIVERY' && subtotal < (branch?.minDeliverySubtotal ?? 0);
  const isDisabled = hasProblem || isClosed || isBelowMinimum;
  return (
    <Stack gap="sm">
      <CartLineList lines={lines} onQuantityChange={setQuantity} onNoteChange={setNote} />
      <SummaryRow label="Tạm tính" amount={subtotal} isTotal />
      <StampHint />
      {branch && fulfilment === 'DELIVERY' && <DeliveryGoal rules={branch} subtotal={subtotal} />}
      {branch && <BranchRescue branch={branch} lines={lines} />}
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
