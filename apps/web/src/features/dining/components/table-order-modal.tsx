import { Button, Modal, Textarea } from '@mantine/core';
import type { TableSession } from '@restaurant/shared';
import { useState } from 'react';
import { QueryState } from '@/components/ui/query-state';
import { SummaryRow } from '@/components/ui/summary-row';
import { type ResolvedCart, toOrderItems } from '@/features/cart/lib/cart-items';
import { useBranchMenu } from '@/features/menu/hooks/use-menu';
import { OrderBuilder } from '@/features/orders/components/order-builder';
import { usePlaceOrder } from '@/features/orders/hooks/use-place-order';
import { notifySuccess } from '@/lib/notify';
import { diningApi } from '../api/dining.api';

interface TableOrderModalProps {
  session: TableSession;
  onClose: () => void;
}

function TableCheckout({ session, cart, onClose }: TableOrderModalProps & { cart: ResolvedCart }) {
  const [note, setNote] = useState('');
  const placeOrder = usePlaceOrder({
    submit: (input: Parameters<typeof diningApi.createOrder>[1]) => diningApi.createOrder(session.id, input),
    onSuccess: ({ code }) => {
      notifySuccess(`Đã chuyển ${code} cho quầy pha chế`);
      onClose();
    },
  });
  return (
    <>
      <Textarea
        label="Ghi chú cho lượt này"
        autosize
        minRows={2}
        value={note}
        onChange={(event) => setNote(event.currentTarget.value)}
      />
      <SummaryRow label="Lượt này" amount={cart.subtotal} isTotal />
      <Button
        size="md"
        loading={placeOrder.isPending}
        disabled={cart.hasProblem}
        onClick={() => placeOrder.mutate({ items: toOrderItems(cart.lines), expectedTotal: cart.subtotal, note })}
      >
        Gửi pha chế
      </Button>
    </>
  );
}

export function TableOrderModal({ session, onClose }: TableOrderModalProps) {
  const query = useBranchMenu(session.branchId);
  return (
    <Modal opened fullScreen onClose={onClose} title={`Gọi món cho bàn ${session.table.name}`}>
      <QueryState query={query}>
        {(menu) => (
          <OrderBuilder menu={menu} stickyTop={60}>
            {(cart) => <TableCheckout session={session} cart={cart} onClose={onClose} />}
          </OrderBuilder>
        )}
      </QueryState>
    </Modal>
  );
}
