'use client';

import { Badge, Text } from '@mantine/core';
import { type RecipeSummary, formatCurrency, formatPercent } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { useRecipes } from '../hooks/use-recipes';
import { RecipeDetailModal } from './recipe-detail-modal';

const LOW_MARGIN_PERCENT = 50;
const INITIAL_FILTERS: { search?: string } = {};

const columns: Column<RecipeSummary>[] = [
  {
    header: 'Món',
    render: ({ productName, categoryName }) => <TwoLineText title={productName} description={categoryName} />,
  },
  { header: 'Giá bán', align: 'right', render: ({ price }) => formatCurrency(price) },
  { header: 'Giá vốn', align: 'right', render: ({ cost }) => (cost === null ? '-' : formatCurrency(cost)) },
  {
    header: 'Lãi gộp',
    align: 'right',
    render: ({ marginPercent }) =>
      marginPercent === null ? (
        '-'
      ) : (
        <Text size="sm" fw={600} c={marginPercent < LOW_MARGIN_PERCENT ? 'red.7' : undefined}>
          {formatPercent(marginPercent)}
        </Text>
      ),
  },
  {
    header: 'Công thức',
    render: ({ version }) =>
      version ? <Badge>Phiên bản {version}</Badge> : <Badge color="turmeric">Chưa có công thức</Badge>,
  },
];

export function RecipeView() {
  const { params, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useRecipes(params);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return (
    <>
      <PageHeader
        title="Công thức và giá vốn"
        actions={<SearchInput placeholder="Tìm món" onSearch={(search) => updateFilters({ search })} />}
      />
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ productId }) => productId}
        emptyText="Không có món phù hợp"
        onRowClick={({ productId }) => setSelectedId(productId)}
        onPageChange={setPage}
      />
      {selectedId && <RecipeDetailModal productId={selectedId} onClose={() => setSelectedId(null)} />}
    </>
  );
}
