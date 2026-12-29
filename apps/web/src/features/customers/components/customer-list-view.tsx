'use client';

import { type CustomerSummary, type LoyaltyTier, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useCustomers } from '../hooks/use-customers';
import { CustomerDrawer } from './customer-drawer';
import { TIER_LABELS, TierBadge } from './tier-badge';

const columns: Column<CustomerSummary>[] = [
  { header: 'Khách', render: ({ name, phone }) => <TwoLineText title={name} description={phone} /> },
  { header: 'Hạng', render: ({ tier }) => <TierBadge status={tier} /> },
  { header: 'Điểm', align: 'right', render: ({ points }) => points },
  { header: 'Số đơn', align: 'right', render: ({ orderCount }) => orderCount },
  { header: 'Chi tiêu một năm', align: 'right', render: ({ yearlySpend }) => formatCurrency(yearlySpend) },
  {
    header: 'Đơn gần nhất',
    render: ({ lastOrderAt }) => (lastOrderAt ? formatDateTime(lastOrderAt) : 'Chưa mua'),
  },
];

export function CustomerListView() {
  const { params, filters, updateFilters, setPage } = useListParams<{ search?: string; tier?: LoyaltyTier }>({});
  const query = useCustomers(params);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return (
    <>
      <PageHeader title="Khách hàng" />
      <FilterBar>
        <SearchInput placeholder="Tên, số điện thoại" w={260} onSearch={(search) => updateFilters({ search })} />
        <FilterSelect
          label="Mọi hạng"
          labels={TIER_LABELS}
          value={filters.tier}
          onChange={(tier) => updateFilters({ tier })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có khách phù hợp"
        minWidth={820}
        onRowClick={({ id }) => setSelectedId(id)}
        onPageChange={setPage}
      />
      {selectedId && <CustomerDrawer id={selectedId} onClose={() => setSelectedId(null)} />}
    </>
  );
}
