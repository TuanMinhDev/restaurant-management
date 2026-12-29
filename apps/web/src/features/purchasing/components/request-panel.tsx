import { Button, Group } from '@mantine/core';
import { PERMISSIONS, type PurchaseRequest, type ReviewInput, formatQuantity } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { DocumentModal } from '@/components/ui/document-modal';
import { PendingFilter } from '@/components/ui/pending-filter';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { useInventoryMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { purchaseApi } from '../api/purchasing.api';
import { usePurchaseRequests } from '../hooks/use-purchasing';
import { OrderFormModal } from './order-form-modal';
import { PurchaseRequestStatusBadge } from './purchasing-badges';
import { RequestFormModal } from './request-form-modal';

const columns: Column<PurchaseRequest>[] = [
  {
    header: 'Đề xuất',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  { header: 'Lý do', render: ({ reason }) => reason },
  { header: 'Cần trước', render: ({ neededOn }) => (neededOn ? formatDay(neededOn) : '-') },
  { header: 'Số mặt hàng', align: 'right', render: ({ items }) => items.length },
  { header: 'Người lập', render: ({ createdBy }) => createdBy.name },
  { header: 'Trạng thái', render: ({ status }) => <PurchaseRequestStatusBadge status={status} /> },
];

const lineColumns: Column<PurchaseRequest['items'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  { header: 'Số lượng', align: 'right', render: ({ item, quantity }) => formatQuantity(quantity, item.unit) },
];

interface RequestDetailModalProps {
  request: PurchaseRequest;
  onOrder: () => void;
  onClose: () => void;
}

function RequestDetailModal({ request, onOrder, onClose }: RequestDetailModalProps) {
  const canReview = useCanReview(PERMISSIONS.PURCHASE_APPROVE)(request.createdBy.id);
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const review = useInventoryMutation({
    mutationFn: (input: ReviewInput) => purchaseApi.reviewRequest(request.id, input),
    successMessage: 'Đã xử lý đề xuất',
    onSuccess: onClose,
  });
  const canOrder = canManage && (request.status === 'APPROVED' || request.status === 'ORDERED');
  return (
    <DocumentModal
      title={`Đề xuất ${request.code}`}
      subtitle={`${request.warehouse.name}, ${formatDateTime(request.createdAt)}`}
      status={<PurchaseRequestStatusBadge status={request.status} />}
      fields={[
        { label: 'Lý do', value: request.reason },
        { label: 'Cần trước ngày', value: request.neededOn && formatDay(request.neededOn) },
        { label: 'Người lập', value: request.createdBy.name },
        { label: 'Người duyệt', value: request.reviewedBy },
        { label: 'Ghi chú duyệt', value: request.reviewNote },
      ]}
      lines={request.items}
      columns={lineColumns}
      getLineId={({ item }) => item.id}
      minWidth={400}
      actions={
        <>
          {request.status === 'PENDING' && canReview && (
            <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate(input)} />
          )}
          {canOrder && <Button onClick={onOrder}>Đặt hàng</Button>}
        </>
      }
      onClose={onClose}
    />
  );
}

export function RequestPanel({ warehouseId }: { warehouseId: number }) {
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const { params, filters, updateFilters, setPage } = useListParams({ isPending: false });
  const query = usePurchaseRequests({ ...params, isPending: filters.isPending || undefined, warehouseId });
  const [selected, setSelected] = useState<PurchaseRequest | null>(null);
  const [ordering, setOrdering] = useState<PurchaseRequest | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <Group mb="md">
        <PendingFilter isPending={filters.isPending} onChange={(isPending) => updateFilters({ isPending })} />
        {canManage && (
          <AddButton ml="auto" onClick={() => setIsCreating(true)}>
            Lập đề xuất
          </AddButton>
        )}
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đề xuất mua hàng"
        minWidth={860}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && (
        <RequestDetailModal
          request={selected}
          onOrder={() => {
            setOrdering(selected);
            setSelected(null);
          }}
          onClose={() => setSelected(null)}
        />
      )}
      {ordering && <OrderFormModal warehouseId={warehouseId} request={ordering} onClose={() => setOrdering(null)} />}
      {isCreating && <RequestFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
