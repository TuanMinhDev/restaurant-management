'use client';

import { Button } from '@mantine/core';
import { type Handover, formatCurrency } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { HandoverStatusBadge } from '@/features/workforce/components/status-badges';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useHandovers } from '../hooks/use-handovers';
import { HandoverDetailModal } from './handover-detail-modal';
import { HandoverFormModal } from './handover-form-modal';

const columns: Column<Handover>[] = [
  {
    header: 'Ca',
    render: ({ shiftName, createdAt }) => <TwoLineText title={shiftName} description={formatDateTime(createdAt)} />,
  },
  { header: 'Người giao', render: ({ fromUser }) => fromUser.name },
  { header: 'Người nhận', render: ({ toUser }) => toUser.name },
  { header: 'Tiền cuối ca', align: 'right', render: ({ closingCash }) => formatCurrency(closingCash) },
  { header: 'Đơn dở', align: 'right', render: ({ openOrderCodes }) => openOrderCodes.length },
  { header: 'Trạng thái', render: ({ status }) => <HandoverStatusBadge status={status} /> },
  { header: 'Quản lý', render: ({ reviewedBy }) => reviewedBy ?? '-' },
];

export function HandoverView() {
  const { data: user } = useCurrentUser();
  const { selectedId, requiredBranch } = useWorkBranch();
  const { params, setPage } = useListParams({});
  const query = useHandovers({ ...params, branchId: selectedId ?? undefined });
  const [isCreating, setIsCreating] = useState(false);
  const [selected, setSelected] = useState<Handover | null>(null);
  const canCreate = user?.branches.some(({ id }) => id === requiredBranch?.id);
  return (
    <>
      <PageHeader
        title="Bàn giao ca"
        actions={
          canCreate && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setIsCreating(true)}>
              Bàn giao ca
            </Button>
          )
        }
      />
      <FilterBar>
        <WorkBranchSelect allowAll />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có biên bản bàn giao"
        onPageChange={setPage}
        onRowClick={setSelected}
      />
      {isCreating && requiredBranch && (
        <HandoverFormModal branchId={requiredBranch.id} onClose={() => setIsCreating(false)} />
      )}
      {selected && <HandoverDetailModal handover={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
