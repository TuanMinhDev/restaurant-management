import { STOCK_ISSUE_KIND_LABELS, type StockIssue } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { useIssues } from '../hooks/use-stock-documents';
import { DocumentToolbar } from './document-toolbar';
import { DocumentStatusBadge } from './inventory-badges';
import { IssueDetailModal } from './issue-detail-modal';
import { IssueFormModal } from './issue-form-modal';

const columns: Column<StockIssue>[] = [
  {
    header: 'Phiếu xuất',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  { header: 'Loại', render: ({ kind }) => STOCK_ISSUE_KIND_LABELS[kind] },
  { header: 'Lý do', render: ({ reason }) => reason },
  { header: 'Số mặt hàng', align: 'right', render: ({ items }) => items.length },
  { header: 'Người lập', render: ({ createdBy }) => createdBy.name },
  { header: 'Trạng thái', render: ({ status }) => <DocumentStatusBadge status={status} /> },
];

export function IssuePanel({ warehouseId }: { warehouseId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams({ isPending: false });
  const query = useIssues({ ...params, isPending: filters.isPending || undefined, warehouseId });
  const [selected, setSelected] = useState<StockIssue | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <DocumentToolbar addLabel="Lập phiếu xuất" onAdd={() => setIsCreating(true)}>
        <PendingFilter isPending={filters.isPending} onChange={(isPending) => updateFilters({ isPending })} />
      </DocumentToolbar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có phiếu xuất"
        minWidth={820}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <IssueDetailModal issue={selected} onClose={() => setSelected(null)} />}
      {isCreating && <IssueFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
