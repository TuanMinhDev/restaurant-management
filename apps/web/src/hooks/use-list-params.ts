import { useState } from 'react';

const DEFAULT_PAGE_SIZE = 20;

export function useListParams<TFilters extends object>(initialFilters: TFilters) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);

  const updateFilters = (changes: Partial<TFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };

  return { params: { ...filters, page, pageSize: DEFAULT_PAGE_SIZE }, filters, updateFilters, setPage };
}
