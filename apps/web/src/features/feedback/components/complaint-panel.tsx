import {
  COMPLAINT_KIND_LABELS,
  COMPLAINT_STATUS_LABELS,
  type Complaint,
  type ComplaintStatus,
} from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useComplaints } from '../hooks/use-feedback';
import { ComplaintDetailModal } from './complaint-detail-modal';
import { ComplaintFormModal } from './complaint-form-modal';
import { ComplaintStatusBadge } from './complaint-status-badge';

const columns: Column<Complaint>[] = [
  {
    header: 'Khách',
    render: ({ customerName, createdAt }) => (
      <TwoLineText title={customerName} description={formatDateTime(createdAt)} />
    ),
  },
  { header: 'Chi nhánh', render: ({ branch }) => branch.name },
  {
    header: 'Nội dung',
    render: ({ kind, description }) => <TwoLineText title={COMPLAINT_KIND_LABELS[kind]} description={description} />,
  },
  { header: 'Người xử lý', render: ({ assignee }) => assignee?.name ?? 'Chưa giao' },
  { header: 'Trạng thái', render: ({ status }) => <ComplaintStatusBadge status={status} /> },
];

export function ComplaintPanel({ branchId }: { branchId?: number }) {
  const { requiredBranch } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: ComplaintStatus }>({});
  const query = useComplaints({ ...params, branchId });
  const [isCreating, setIsCreating] = useState(false);
  const [selected, setSelected] = useState<Complaint | null>(null);
  return (
    <>
      <FilterBar>
        <FilterSelect
          label="Mọi trạng thái"
          labels={COMPLAINT_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
        <AddButton ml="auto" onClick={() => setIsCreating(true)}>
          Ghi khiếu nại
        </AddButton>
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có khiếu nại"
        minWidth={860}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {isCreating && requiredBranch && (
        <ComplaintFormModal branchId={requiredBranch.id} onClose={() => setIsCreating(false)} />
      )}
      {selected && <ComplaintDetailModal complaint={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
