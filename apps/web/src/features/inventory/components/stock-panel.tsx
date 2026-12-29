import { Select, SimpleGrid } from '@mantine/core';
import {
  STOCK_ALERT_LABELS,
  type StockAlert,
  type StockLevel,
  formatCurrency,
  formatQuantity,
} from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { StatCard } from '@/components/ui/stat-card';
import { useListParams } from '@/hooks/use-list-params';
import { toOptions } from '@/lib/to-options';
import { FilterBar } from '@/components/ui/filter-bar';
import { useInventoryCategories, useStock, useStockSummary } from '../hooks/use-inventory';
import { StockAlertBadges } from './inventory-badges';
import { StockDetailModal } from './stock-detail-modal';

interface StockFilters {
  search?: string;
  categoryId?: number;
  alert?: StockAlert;
}

const INITIAL_FILTERS: StockFilters = {};

const columns: Column<StockLevel>[] = [
  {
    header: 'Mặt hàng',
    render: ({ item, categoryName }) => <TwoLineText title={item.name} description={`${item.code}, ${categoryName}`} />,
  },
  { header: 'Tồn', align: 'right', render: ({ quantity, item }) => formatQuantity(quantity, item.unit) },
  {
    header: 'Khả dụng',
    align: 'right',
    render: ({ available, reserved, item }) => (
      <TwoLineText
        title={formatQuantity(available, item.unit)}
        description={reserved > 0 && `Giữ cho đơn ${formatQuantity(reserved)}`}
      />
    ),
  },
  { header: 'Đang về', align: 'right', render: ({ incoming }) => (incoming ? formatQuantity(incoming) : '-') },
  {
    header: 'Định mức',
    align: 'right',
    render: ({ minQuantity, maxQuantity }) =>
      [minQuantity, maxQuantity]
        .filter(Boolean)
        .map((quantity) => formatQuantity(quantity))
        .join(' - ') || '-',
  },
  { header: 'Giá trị', align: 'right', render: ({ value }) => formatCurrency(value) },
  { header: 'Tình trạng', render: ({ alerts }) => <StockAlertBadges alerts={alerts} /> },
];

function StockSummaryCards({ warehouseId }: { warehouseId: number }) {
  const { data } = useStockSummary(warehouseId);
  if (!data) return null;
  const { NEGATIVE, OUT, LOW, EXPIRED, EXPIRING } = data.alertCounts;
  return (
    <SimpleGrid cols={{ base: 2, md: 4 }} mb="md">
      <StatCard label="Giá trị tồn kho" value={formatCurrency(data.value)} />
      <StatCard label="Mặt hàng còn tồn" value={String(data.itemCount)} />
      <StatCard label="Dưới định mức hoặc hết" value={String(NEGATIVE + OUT + LOW)} />
      <StatCard label="Sắp hoặc đã hết hạn" value={String(EXPIRED + EXPIRING)} />
    </SimpleGrid>
  );
}

export function StockPanel({ warehouseId }: { warehouseId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useStock({ ...params, warehouseId });
  const { data: categories = [] } = useInventoryCategories();
  const [selected, setSelected] = useState<StockLevel | null>(null);
  return (
    <>
      <StockSummaryCards warehouseId={warehouseId} />
      <FilterBar>
        <SearchInput placeholder="Tên hoặc mã hàng" onSearch={(search) => updateFilters({ search })} />
        <Select
          aria-label="Nhóm hàng"
          placeholder="Mọi nhóm hàng"
          clearable
          data={toOptions(categories)}
          value={filters.categoryId ? String(filters.categoryId) : null}
          onChange={(value) => updateFilters({ categoryId: value ? Number(value) : undefined })}
        />
        <FilterSelect
          label="Mọi tình trạng"
          labels={STOCK_ALERT_LABELS}
          value={filters.alert}
          onChange={(alert) => updateFilters({ alert })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ item }) => item.id}
        emptyText="Không có mặt hàng phù hợp"
        minWidth={900}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && <StockDetailModal warehouseId={warehouseId} level={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
