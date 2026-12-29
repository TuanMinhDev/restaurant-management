'use client';

import { Text } from '@mantine/core';
import { ASSET_STATUS_LABELS, type Asset, type AssetStatus, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { formatDay } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useAssets } from '../hooks/use-assets';
import { AssetDetailModal } from './asset-detail-modal';
import { AssetFormModal } from './asset-form-modal';
import { AssetStatusBadge } from './asset-status-badge';

const columns: Column<Asset>[] = [
  {
    header: 'Thiết bị',
    render: ({ name, code, groupName }) => <TwoLineText title={name} description={`${code}, ${groupName}`} />,
  },
  { header: 'Chi nhánh', render: ({ branch }) => branch.name },
  {
    header: 'Bảo trì tới',
    render: ({ nextMaintenanceOn, isMaintenanceDue }) => (
      <Text size="sm" c={isMaintenanceDue ? 'red' : undefined}>
        {nextMaintenanceOn ? `${formatDay(nextMaintenanceOn)}${isMaintenanceDue ? ', đến hạn' : ''}` : 'Không có'}
      </Text>
    ),
  },
  { header: 'Đã chi sửa', align: 'right', render: ({ maintenanceCost }) => formatCurrency(maintenanceCost) },
  { header: 'Tình trạng', render: ({ status }) => <AssetStatusBadge status={status} /> },
];

export function AssetView() {
  const { requiredBranch, selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<{ search?: string; status?: AssetStatus }>({});
  const query = useAssets({ ...params, branchId: selectedId ?? undefined });
  const [isCreating, setIsCreating] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  return (
    <>
      <PageHeader
        title="Thiết bị"
        actions={requiredBranch && <AddButton onClick={() => setIsCreating(true)}>Thêm thiết bị</AddButton>}
      />
      <FilterBar>
        <SearchInput placeholder="Tên, mã, nhóm" w={220} onSearch={(search) => updateFilters({ search })} />
        <WorkBranchSelect allowAll />
        <FilterSelect
          label="Mọi tình trạng"
          labels={ASSET_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có thiết bị"
        minWidth={820}
        onRowClick={({ id }) => setDetailId(id)}
        onPageChange={setPage}
      />
      {isCreating && requiredBranch && (
        <AssetFormModal branchId={requiredBranch.id} asset={null} onClose={() => setIsCreating(false)} />
      )}
      {detailId && <AssetDetailModal id={detailId} onClose={() => setDetailId(null)} />}
    </>
  );
}
