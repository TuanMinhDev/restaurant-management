import { type StockTransfer, TRANSFER_STATUS_LABELS, type TransferStatus } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { useTransfers } from '../hooks/use-stock-documents';
import { DocumentToolbar } from './document-toolbar';
import { TransferStatusBadge } from './inventory-badges';
import { TransferDetailModal } from './transfer-detail-modal';
import { TransferFormModal } from './transfer-form-modal';

const columns: Column<StockTransfer>[] = [
  {
    header: 'Phiếu chuyển',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  { header: 'Từ kho', render: ({ fromWarehouse }) => fromWarehouse.name },
  { header: 'Đến kho', render: ({ toWarehouse }) => toWarehouse.name },
  { header: 'Số mặt hàng', align: 'right', render: ({ items }) => items.length },
  { header: 'Người yêu cầu', render: ({ requestedBy }) => requestedBy.name },
  { header: 'Trạng thái', render: ({ status }) => <TransferStatusBadge status={status} /> },
];

export function TransferPanel({ warehouseId }: { warehouseId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: TransferStatus }>({});
  const query = useTransfers({ ...params, warehouseId });
  const [selected, setSelected] = useState<StockTransfer | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <DocumentToolbar addLabel="Yêu cầu chuyển" onAdd={() => setIsCreating(true)}>
        <FilterSelect
          label="Mọi trạng thái"
          labels={TRANSFER_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </DocumentToolbar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có phiếu chuyển kho"
        minWidth={860}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <TransferDetailModal transfer={selected} onClose={() => setSelected(null)} />}
      {isCreating && <TransferFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
