import { Button } from '@mantine/core';
import {
  OPEN_PURCHASE_ORDER_STATUSES,
  PERMISSIONS,
  type PurchaseOrder,
  type PurchaseOrderActionInput,
  formatCurrency,
  formatQuantity,
} from '@restaurant/shared';
import { useState } from 'react';
import type { Column } from '@/components/ui/data-table';
import { DocumentModal } from '@/components/ui/document-modal';
import { ReasonModal } from '@/components/ui/reason-modal';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useInventoryMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { purchaseApi } from '../api/purchasing.api';
import { PurchaseOrderStatusBadge } from './purchasing-badges';

const columns: Column<PurchaseOrder['items'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  { header: 'Đặt', align: 'right', render: ({ quantity, unitName }) => formatQuantity(quantity, unitName) },
  {
    header: 'Đã nhận',
    align: 'right',
    render: ({ receivedQuantity, unitName }) => formatQuantity(receivedQuantity, unitName),
  },
  { header: 'Đơn giá', align: 'right', render: ({ unitPrice }) => formatCurrency(unitPrice) },
  {
    header: 'Thành tiền',
    align: 'right',
    render: ({ quantity, unitPrice }) => formatCurrency(Math.round(quantity * unitPrice)),
  },
];

const CLOSE_LABELS = { CLOSE: 'Kết thúc đơn', CANCEL: 'Hủy đơn' };

interface OrderDetailModalProps {
  order: PurchaseOrder;
  onReceive: () => void;
  onClose: () => void;
}

export function OrderDetailModal({ order, onReceive, onClose }: OrderDetailModalProps) {
  const { can } = usePermissions();
  const [closing, setClosing] = useState<'CLOSE' | 'CANCEL' | null>(null);
  const run = useInventoryMutation({
    mutationFn: (input: PurchaseOrderActionInput) => purchaseApi.runOrderAction(order.id, input),
    successMessage: 'Đã cập nhật đơn đặt hàng',
    onSuccess: onClose,
  });
  const isOpen = OPEN_PURCHASE_ORDER_STATUSES.includes(order.status);
  const closeAction = order.status === 'PARTIAL' ? 'CLOSE' : 'CANCEL';
  return (
    <>
      <DocumentModal
        title={`Đơn đặt ${order.code}`}
        subtitle={`${order.warehouse.name}, ${formatDateTime(order.createdAt)}`}
        status={<PurchaseOrderStatusBadge status={order.status} />}
        fields={[
          { label: 'Nhà cung cấp', value: order.supplier.name },
          { label: 'Theo đề xuất', value: order.request?.code },
          { label: 'Dự kiến giao', value: order.expectedOn && formatDay(order.expectedOn) },
          { label: 'Tổng tiền', value: formatCurrency(order.total) },
          { label: 'Người đặt', value: order.createdBy },
          { label: 'Ghi chú', value: order.cancelReason ?? order.note },
        ]}
        lines={order.items}
        columns={columns}
        getLineId={({ item }) => item.id}
        minWidth={600}
        actions={
          isOpen && (
            <>
              {can(PERMISSIONS.PURCHASE_MANAGE) && (
                <Button variant="default" onClick={() => setClosing(closeAction)}>
                  {CLOSE_LABELS[closeAction]}
                </Button>
              )}
              {can(PERMISSIONS.PURCHASE_MANAGE) && order.status === 'ORDERED' && (
                <Button
                  variant="light"
                  loading={run.isPending}
                  onClick={() => run.mutate({ action: 'CONFIRM', reason: null })}
                >
                  Nhà cung cấp đã xác nhận
                </Button>
              )}
              {can(PERMISSIONS.INVENTORY_MANAGE) && <Button onClick={onReceive}>Nhận hàng</Button>}
            </>
          )
        }
        onClose={onClose}
      />
      {closing && (
        <ReasonModal
          title={CLOSE_LABELS[closing]}
          submitLabel={CLOSE_LABELS[closing]}
          isSubmitting={run.isPending}
          onSubmit={(reason) => run.mutate({ action: closing, reason })}
          onClose={() => setClosing(null)}
        />
      )}
    </>
  );
}
