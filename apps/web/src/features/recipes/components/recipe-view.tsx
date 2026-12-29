'use client';

import { Group, Pagination } from '@mantine/core';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { SearchInput } from '@/components/ui/search-input';
import { useListParams } from '@/hooks/use-list-params';
import { useRecipes } from '../hooks/use-recipes';
import { RecipeCard } from './recipe-card';
import classes from './recipe-card.module.css';
import { RecipeDetailModal } from './recipe-detail-modal';

const INITIAL_FILTERS: { search?: string } = {};

export function RecipeView() {
  const { params, updateFilters, setPage } = useListParams(INITIAL_FILTERS);
  const query = useRecipes(params);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return (
    <>
      <PageHeader
        title="Công thức và giá vốn"
        description="Bấm vào một món để xem pha một cốc thì trừ kho những gì, vốn và lãi bao nhiêu."
        actions={<SearchInput placeholder="Tìm món" onSearch={(search) => updateFilters({ search })} />}
      />
      <QueryState query={query}>
        {({ items, total, page, pageSize }) => (
          <>
            {items.length === 0 && <EmptyState title="Không có món phù hợp" />}
            <div className={classes.grid}>
              {items.map((recipe) => (
                <RecipeCard key={recipe.productId} recipe={recipe} onSelect={() => setSelectedId(recipe.productId)} />
              ))}
            </div>
            {total > pageSize && (
              <Group justify="flex-end" mt="md">
                <Pagination total={Math.ceil(total / pageSize)} value={page} onChange={setPage} />
              </Group>
            )}
          </>
        )}
      </QueryState>
      {selectedId && <RecipeDetailModal productId={selectedId} onClose={() => setSelectedId(null)} />}
    </>
  );
}
