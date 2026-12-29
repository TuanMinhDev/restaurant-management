import { type StockReceipt, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { useReceipts } from '../hooks/use-stock-documents';
import { DocumentToolbar } from './document-toolbar';
import { DocumentStatusBadge } from './inventory-badges';
import { ReceiptDetailModal } from './receipt-detail-modal';
import { ReceiptFormModal } from './receipt-form-modal';

const columns: Column<StockReceipt>[] = [
  {
    header: 'Phiếu nhập',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  {
    header: 'Nhà cung cấp',
    render: ({ supplier, purchaseOrder }) => (
      <TwoLineText title={supplier?.name ?? 'Nhập khác'} description={purchaseOrder && `Đơn ${purchaseOrder.code}`} />
    ),
  },
  { header: 'Số mặt hàng', align: 'right', render: ({ items }) => items.length },
  { header: 'Tổng tiền', align: 'right', render: ({ total }) => formatCurrency(total) },
  { header: 'Người lập', render: ({ createdBy }) => createdBy.name },
  { header: 'Trạng thái', render: ({ status }) => <DocumentStatusBadge status={status} /> },
];

export function ReceiptPanel({ warehouseId }: { warehouseId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams({ isPending: false });
  const query = useReceipts({ ...params, isPending: filters.isPending || undefined, warehouseId });
  const [selected, setSelected] = useState<StockReceipt | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <DocumentToolbar addLabel="Lập phiếu nhập" onAdd={() => setIsCreating(true)}>
        <PendingFilter isPending={filters.isPending} onChange={(isPending) => updateFilters({ isPending })} />
      </DocumentToolbar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có phiếu nhập"
        minWidth={860}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <ReceiptDetailModal receipt={selected} onClose={() => setSelected(null)} />}
      {isCreating && <ReceiptFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
