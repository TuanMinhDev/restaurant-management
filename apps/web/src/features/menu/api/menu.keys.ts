import type { ProductQuery } from '@restaurant/shared';

const all = ['menu'] as const;

export const menuKeys = {
  all,
  branchMenu: (branchId: number | null) => [...all, 'branch-menu', branchId] as const,
  branchProducts: (branchId: number | null) => [...all, 'branch-products', branchId] as const,
  branchOptions: (branchId: number) => [...all, 'branch-options', branchId] as const,
  categories: () => [...all, 'categories'] as const,
  products: (query: ProductQuery) => [...all, 'products', query] as const,
  priceHistory: (productId: number) => [...all, 'price-history', productId] as const,
};
