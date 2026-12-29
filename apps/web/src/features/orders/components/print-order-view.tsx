'use client';

import type { OrderDetail } from '@restaurant/shared';
import { useQueryParams } from '@/hooks/use-route';
import { useEffect } from 'react';
import { QueryState } from '@/components/ui/query-state';
import { useOrder } from '../hooks/use-orders';
import { CupLabels } from './cup-labels';
import { OrderReceipt } from './order-receipt';

function PrintDocument({ order, isReceipt }: { order: OrderDetail; isReceipt: boolean }) {
  useEffect(() => {
    void document.fonts.ready.then(() => window.print());
  }, []);
  return isReceipt ? <OrderReceipt order={order} /> : <CupLabels order={order} />;
}

export function PrintOrderView({ orderId }: { orderId: number }) {
  const query = useOrder(orderId);
  const isReceipt = useQueryParams().get('kind') === 'receipt';
  return <QueryState query={query}>{(order) => <PrintDocument order={order} isReceipt={isReceipt} />}</QueryState>;
}
