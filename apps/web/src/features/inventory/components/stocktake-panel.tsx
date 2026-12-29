import {
  STOCKTAKE_STATUS_LABELS,
  type StocktakeStatus,
  type StocktakeSummary,
  formatCurrency,
} from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { useStocktakes } from '../hooks/use-stock-documents';
import { DocumentToolbar } from './document-toolbar';
import { StocktakeStatusBadge } from './inventory-badges';
import { StocktakeDetailModal } from './stocktake-detail-modal';
import { StocktakeFormModal } from './stocktake-form-modal';

const columns: Column<StocktakeSummary>[] = [
  {
    header: 'Đợt kiểm kê',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  { header: 'Phạm vi', render: ({ categoryName }) => categoryName ?? 'Toàn bộ kho' },
  { header: 'Người đếm', render: ({ assignee }) => assignee.name },
  { header: 'Đã đếm', align: 'right', render: ({ countedCount, itemCount }) => `${countedCount}/${itemCount}` },
  {
    header: 'Giá trị lệch',
    align: 'right',
    render: ({ varianceValue }) => (varianceValue === null ? '-' : formatCurrency(varianceValue)),
  },
  { header: 'Trạng thái', render: ({ status }) => <StocktakeStatusBadge status={status} /> },
];

export function StocktakePanel({ warehouseId }: { warehouseId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: StocktakeStatus }>({});
  const query = useStocktakes({ ...params, warehouseId });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <DocumentToolbar addLabel="Mở đợt kiểm kê" onAdd={() => setIsCreating(true)}>
        <FilterSelect
          label="Mọi trạng thái"
          labels={STOCKTAKE_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </DocumentToolbar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đợt kiểm kê"
        minWidth={840}
        onRowClick={({ id }) => setSelectedId(id)}
        onPageChange={setPage}
      />
      {selectedId && <StocktakeDetailModal stocktakeId={selectedId} onClose={() => setSelectedId(null)} />}
      {isCreating && <StocktakeFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
