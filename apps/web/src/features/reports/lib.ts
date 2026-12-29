import { type SalesFigures, formatCurrency, formatPercent } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';

export const formatRate = (rate: number | null) => (rate === null ? 'Chưa có' : formatPercent(rate * 100));

export function describeChange(current: number, previous: number) {
  if (previous <= 0) return 'Kỳ trước chưa có số liệu';
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return 'Bằng kỳ trước';
  return `${change > 0 ? 'Tăng' : 'Giảm'} ${Math.abs(change)}% so với kỳ trước`;
}

export const salesColumns: Column<SalesFigures>[] = [
  { header: 'Số đơn', align: 'right', render: ({ orders }) => orders },
  { header: 'Doanh thu', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
];
