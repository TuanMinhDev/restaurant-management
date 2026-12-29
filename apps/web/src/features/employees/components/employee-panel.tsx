import { Badge, Select } from '@mantine/core';
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_TYPE_LABELS, type EmployeeSummary } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { formatDay } from '@/lib/format-date';
import { toOptions } from '@/lib/to-options';
import { FilterBar } from '@/components/ui/filter-bar';
import { useEmployees, usePositions } from '../hooks/use-employees';
import { EmployeeFormModal } from './employee-form-modal';

interface EmployeeFilters {
  search?: string;
  positionId?: number;
}

const INITIAL_FILTERS: EmployeeFilters = {};

const joinNames = (items: { name: string }[]) => items.map(({ name }) => name).join(', ');

const columns: Column<EmployeeSummary>[] = [
  { header: 'Nhân viên', render: ({ fullName, phone }) => <TwoLineText title={fullName} description={phone} /> },
  { header: 'Chi nhánh', render: ({ branches }) => joinNames(branches) },
  {
    header: 'Vị trí',
    render: ({ positions }) => joinNames(positions) || <Badge color="turmeric">Chưa khai báo</Badge>,
  },
  { header: 'Loại hình', render: ({ employmentType }) => EMPLOYMENT_TYPE_LABELS[employmentType] },
  { header: 'Hết hợp đồng', render: ({ contractEndsOn }) => (contractEndsOn ? formatDay(contractEndsOn) : '-') },
  {
    header: 'Trạng thái',
    render: ({ status }) => (
      <Badge color={status === 'WORKING' ? 'leaf' : 'gray'}>{EMPLOYMENT_STATUS_LABELS[status]}</Badge>
    ),
  },
];

export function EmployeePanel({ canManage }: { canManage: boolean }) {
  const { selectedId } = useWorkBranch();
  const { data: positions = [] } = usePositions();
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useEmployees({ ...params, branchId: selectedId ?? undefined });
  const [editing, setEditing] = useState<EmployeeSummary | null>(null);
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <SearchInput placeholder="Tên hoặc số điện thoại" onSearch={(search) => updateFilters({ search })} />
        <Select
          aria-label="Vị trí"
          placeholder="Mọi vị trí"
          clearable
          data={toOptions(positions)}
          value={filters.positionId ? String(filters.positionId) : null}
          onChange={(value) => updateFilters({ positionId: value ? Number(value) : undefined })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có nhân viên phù hợp"
        onPageChange={setPage}
        onRowClick={canManage ? setEditing : undefined}
      />
      {editing && <EmployeeFormModal employee={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
