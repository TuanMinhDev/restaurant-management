import {
  PERMISSIONS,
  type ReviewInput,
  STOCK_ISSUE_KIND_LABELS,
  type StockIssue,
  formatQuantity,
} from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { DocumentModal } from '@/components/ui/document-modal';
import { ReviewActions } from '@/components/ui/review-actions';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { formatDateTime } from '@/lib/format-date';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryMutation } from '../hooks/use-inventory-mutation';
import { DocumentStatusBadge } from './inventory-badges';

const columns: Column<StockIssue['items'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  { header: 'Số lượng', align: 'right', render: ({ item, quantity }) => formatQuantity(quantity, item.unit) },
];

interface IssueDetailModalProps {
  issue: StockIssue;
  onClose: () => void;
}

export function IssueDetailModal({ issue, onClose }: IssueDetailModalProps) {
  const canReview = useCanReview(PERMISSIONS.INVENTORY_APPROVE);
  const review = useInventoryMutation({
    mutationFn: (input: ReviewInput) => stockDocumentApi.reviewIssue(issue.id, input),
    successMessage: 'Đã xử lý phiếu xuất',
    onSuccess: onClose,
  });
  return (
    <DocumentModal
      title={`Phiếu xuất ${issue.code}`}
      subtitle={`${issue.warehouse.name}, ${formatDateTime(issue.createdAt)}`}
      status={<DocumentStatusBadge status={issue.status} />}
      fields={[
        { label: 'Loại', value: STOCK_ISSUE_KIND_LABELS[issue.kind] },
        { label: 'Lý do', value: issue.reason },
        { label: 'Bên nhận', value: issue.supplier?.name ?? issue.recipient },
        { label: 'Người lập', value: issue.createdBy.name },
        { label: 'Người duyệt', value: issue.reviewedBy },
        { label: 'Ghi chú duyệt', value: issue.reviewNote },
      ]}
      lines={issue.items}
      columns={columns}
      getLineId={({ item }) => item.id}
      minWidth={400}
      actions={
        issue.status === 'PENDING' &&
        canReview(issue.createdBy.id) && (
          <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate(input)} />
        )
      }
      onClose={onClose}
    />
  );
}
