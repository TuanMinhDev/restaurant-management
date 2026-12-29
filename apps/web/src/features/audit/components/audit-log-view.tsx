'use client';

import { Select } from '@mantine/core';
import type { AuditEntry, AuditQuery } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { DateInput } from '@/components/ui/date-input';
import { FilterBar } from '@/components/ui/filter-bar';
import { useAuditLogs } from '../hooks/use-audit-logs';
import { ENTITY_LABELS, getActionLabel } from '../lib';
import { AuditDetailModal } from './audit-detail-modal';

type AuditFilters = Pick<AuditQuery, 'actor' | 'entity' | 'from' | 'to'>;

const INITIAL_FILTERS: AuditFilters = {};

const columns: Column<AuditEntry>[] = [
  { header: 'Thời gian', render: ({ createdAt }) => formatDateTime(createdAt) },
  { header: 'Người thực hiện', render: ({ actor }) => actor ?? 'Hệ thống' },
  { header: 'Thao tác', render: ({ action }) => getActionLabel(action) },
  {
    header: 'Đối tượng',
    render: ({ entity, entityId }) => `${ENTITY_LABELS[entity] ?? entity}${entityId ? ` #${entityId}` : ''}`,
  },
];

export function AuditLogView() {
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useAuditLogs(params);
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  return (
    <>
      <PageHeader title="Nhật ký hệ thống" />
      <FilterBar>
        <SearchInput placeholder="Tên người thực hiện" onSearch={(actor) => updateFilters({ actor })} />
        <Select
          aria-label="Đối tượng"
          placeholder="Mọi đối tượng"
          clearable
          data={Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label }))}
          value={filters.entity ?? null}
          onChange={(entity) => updateFilters({ entity: entity ?? undefined })}
        />
        <DateInput
          aria-label="Từ ngày"
          placeholder="Từ ngày"
          clearable
          value={filters.from ?? ''}
          onChange={(value) => updateFilters({ from: value || undefined })}
        />
        <DateInput
          aria-label="Đến ngày"
          placeholder="Đến ngày"
          clearable
          value={filters.to ?? ''}
          onChange={(value) => updateFilters({ to: value || undefined })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có nhật ký phù hợp"
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <AuditDetailModal entry={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
