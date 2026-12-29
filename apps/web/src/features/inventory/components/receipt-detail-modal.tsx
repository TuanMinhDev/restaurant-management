import { PERMISSIONS, type ReviewInput, type StockReceipt, formatCurrency, formatQuantity } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { DocumentModal } from '@/components/ui/document-modal';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryMutation } from '../hooks/use-inventory-mutation';
import { DocumentStatusBadge } from './inventory-badges';

type ReceiptLine = StockReceipt['items'][number] & { id: number };

const columns: Column<ReceiptLine>[] = [
  { header: 'Mặt hàng', render: ({ item, note }) => <TwoLineText title={item.name} description={note} /> },
  {
    header: 'Nhận',
    align: 'right',
    render: ({ receivedQuantity, unitName }) => formatQuantity(receivedQuantity, unitName),
  },
  {
    header: 'Đạt',
    align: 'right',
    render: ({ acceptedQuantity, unitName }) => formatQuantity(acceptedQuantity, unitName),
  },
  { header: 'Đơn giá', align: 'right', render: ({ unitPrice }) => formatCurrency(unitPrice) },
  {
    header: 'Lô, hạn dùng',
    render: ({ lotCode, expiresOn }) => [lotCode, expiresOn && formatDay(expiresOn)].filter(Boolean).join(', ') || '-',
  },
];

interface ReceiptDetailModalProps {
  receipt: StockReceipt;
  onClose: () => void;
}

export function ReceiptDetailModal({ receipt, onClose }: ReceiptDetailModalProps) {
  const canReview = useCanReview(PERMISSIONS.INVENTORY_APPROVE);
  const review = useInventoryMutation({
    mutationFn: (input: ReviewInput) => stockDocumentApi.reviewReceipt(receipt.id, input),
    successMessage: 'Đã xử lý phiếu nhập',
    onSuccess: onClose,
  });
  return (
    <DocumentModal
      title={`Phiếu nhập ${receipt.code}`}
      subtitle={`${receipt.warehouse.name}, ${formatDateTime(receipt.createdAt)}`}
      status={<DocumentStatusBadge status={receipt.status} />}
      fields={[
        { label: 'Nhà cung cấp', value: receipt.supplier?.name },
        { label: 'Đơn đặt hàng', value: receipt.purchaseOrder?.code },
        { label: 'Số chứng từ', value: receipt.documentNo },
        { label: 'Chi phí kèm theo', value: formatCurrency(receipt.extraCost) },
        { label: 'Tổng tiền', value: formatCurrency(receipt.total) },
        { label: 'Người lập', value: receipt.createdBy.name },
        { label: 'Người duyệt', value: receipt.reviewedBy },
        { label: 'Ghi chú', value: receipt.reviewNote ?? receipt.note },
      ]}
      lines={receipt.items.map((line, id) => ({ ...line, id }))}
      columns={columns}
      getLineId={({ id }) => id}
      minWidth={640}
      actions={
        receipt.status === 'PENDING' &&
        canReview(receipt.createdBy.id) && (
          <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate(input)} />
        )
      }
      onClose={onClose}
    />
  );
}
