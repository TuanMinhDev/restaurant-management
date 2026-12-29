'use client';

import { INCIDENT_KIND_LABELS, INCIDENT_STATUS_LABELS, type Incident, type IncidentStatus } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useIncidents } from '../hooks/use-incidents';
import { IncidentSeverityBadge, IncidentStatusBadge } from './incident-badges';
import { IncidentDetailModal } from './incident-detail-modal';
import { IncidentFormModal } from './incident-form-modal';

const columns: Column<Incident>[] = [
  {
    header: 'Sự cố',
    render: ({ title, kind, asset }) => (
      <TwoLineText
        title={title}
        description={asset ? `${INCIDENT_KIND_LABELS[kind]}, ${asset.name}` : INCIDENT_KIND_LABELS[kind]}
      />
    ),
  },
  { header: 'Mức độ', render: ({ severity }) => <IncidentSeverityBadge status={severity} /> },
  {
    header: 'Xảy ra',
    render: ({ occurredAt, reporter }) => (
      <TwoLineText title={formatDateTime(occurredAt)} description={`${reporter.name} báo`} />
    ),
  },
  { header: 'Chi nhánh', render: ({ branch }) => branch.name },
  { header: 'Người xử lý', render: ({ assignee }) => assignee?.name ?? 'Chưa giao' },
  { header: 'Trạng thái', render: ({ status }) => <IncidentStatusBadge status={status} /> },
];

export function IncidentView() {
  const { requiredBranch, selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: IncidentStatus }>({});
  const query = useIncidents({ ...params, branchId: selectedId ?? undefined });
  const [isReporting, setIsReporting] = useState(false);
  const [selected, setSelected] = useState<Incident | null>(null);
  return (
    <>
      <PageHeader
        title="Sự cố"
        actions={requiredBranch && <AddButton onClick={() => setIsReporting(true)}>Báo sự cố</AddButton>}
      />
      <FilterBar>
        <WorkBranchSelect allowAll />
        <FilterSelect
          label="Mọi trạng thái"
          labels={INCIDENT_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có sự cố"
        minWidth={900}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {isReporting && requiredBranch && (
        <IncidentFormModal branchId={requiredBranch.id} onClose={() => setIsReporting(false)} />
      )}
      {selected && <IncidentDetailModal incident={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
