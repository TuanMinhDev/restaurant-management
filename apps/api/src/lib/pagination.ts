import type { Paginated } from '@restaurant/shared';

interface PageQuery {
  page: number;
  pageSize: number;
}

export const toPageArgs = ({ page, pageSize }: PageQuery) => ({ skip: (page - 1) * pageSize, take: pageSize });

export const toPaginated = <T>(items: T[], total: number, { page, pageSize }: PageQuery): Paginated<T> => ({
  items,
  total,
  page,
  pageSize,
});
