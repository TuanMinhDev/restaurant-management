import { Button } from '@mantine/core';
import { PERMISSIONS, type StockTransfer, formatQuantity } from '@restaurant/shared';
import { useState } from 'react';
import type { Column } from '@/components/ui/data-table';
import { DocumentModal } from '@/components/ui/document-modal';
import { ReasonModal } from '@/components/ui/reason-modal';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { formatDateTime } from '@/lib/format-date';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryMutation } from '../hooks/use-inventory-mutation';
import { TransferStatusBadge } from './inventory-badges';
import { type TransferStep, TransferStepModal } from './transfer-step-modal';

const formatOptional = (quantity: number | null, unit: string) =>
  quantity === null ? '-' : formatQuantity(quantity, unit);

const columns: Column<StockTransfer['items'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  {
    header: 'Yêu cầu',
    align: 'right',
    render: ({ item, requestedQuantity }) => formatQuantity(requestedQuantity, item.unit),
  },
  {
    header: 'Đã xuất',
    align: 'right',
    render: ({ item, shippedQuantity }) => formatOptional(shippedQuantity, item.unit),
  },
  {
    header: 'Đã nhận',
    align: 'right',
    render: ({ item, receivedQuantity }) => formatOptional(receivedQuantity, item.unit),
  },
];

interface TransferDetailModalProps {
  transfer: StockTransfer;
  onClose: () => void;
}

export function TransferDetailModal({ transfer, onClose }: TransferDetailModalProps) {
  const { data: user } = useCurrentUser();
  const canReview = useCanReview(PERMISSIONS.INVENTORY_APPROVE)(transfer.requestedBy.id);
  const [step, setStep] = useState<TransferStep | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const isOwner = user?.id === transfer.requestedBy.id;
  const canShip = transfer.canShip && canReview;
  const canClose = transfer.status === 'REQUESTED' && (isOwner || transfer.canShip);
  const closeLabel = isOwner ? 'Hủy yêu cầu' : 'Từ chối';
  const close = useInventoryMutation({
    mutationFn: (reason: string) => stockDocumentApi.closeTransfer(transfer.id, reason),
    successMessage: 'Đã đóng phiếu chuyển',
    onSuccess: onClose,
  });
  if (step) return <TransferStepModal transfer={transfer} step={step} onDone={onClose} onClose={() => setStep(null)} />;
  return (
    <>
      <DocumentModal
        title={`Phiếu chuyển ${transfer.code}`}
        subtitle={`${transfer.fromWarehouse.name} đến ${transfer.toWarehouse.name}`}
        status={<TransferStatusBadge status={transfer.status} />}
        fields={[
          { label: 'Lý do', value: transfer.reason },
          { label: 'Người yêu cầu', value: `${transfer.requestedBy.name}, ${formatDateTime(transfer.createdAt)}` },
          {
            label: 'Người xuất',
            value: transfer.shippedAt && `${transfer.shippedBy}, ${formatDateTime(transfer.shippedAt)}`,
          },
          {
            label: 'Người nhận',
            value: transfer.receivedAt && `${transfer.receivedBy}, ${formatDateTime(transfer.receivedAt)}`,
          },
          { label: 'Ghi chú khi đóng phiếu', value: transfer.closeNote },
        ]}
        lines={transfer.items}
        columns={columns}
        getLineId={({ item }) => item.id}
        actions={
          (canClose || canShip || transfer.canReceive) && (
            <>
              {canClose && (
                <Button variant="default" onClick={() => setIsClosing(true)}>
                  {closeLabel}
                </Button>
              )}
              {canShip && <Button onClick={() => setStep('ship')}>Xuất kho</Button>}
              {transfer.canReceive && <Button onClick={() => setStep('receive')}>Nhận hàng</Button>}
            </>
          )
        }
        onClose={onClose}
      />
      {isClosing && (
        <ReasonModal
          title={closeLabel}
          submitLabel={closeLabel}
          isSubmitting={close.isPending}
          onSubmit={(reason) => close.mutate(reason)}
          onClose={() => setIsClosing(false)}
        />
      )}
    </>
  );
}
