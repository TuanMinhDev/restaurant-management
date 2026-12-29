import {
  ADJUSTMENT_KIND_LABELS,
  NEGATIVE_ADJUSTMENTS,
  type PayrollAdjustment,
  formatCurrency,
} from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';

export const adjustmentColumns: Column<PayrollAdjustment>[] = [
  {
    header: 'Khoản',
    render: ({ kind, reason }) => <TwoLineText title={ADJUSTMENT_KIND_LABELS[kind]} description={reason} />,
  },
  { header: 'Tháng lương', render: ({ month }) => month.split('-').reverse().join('/') },
  {
    header: 'Số tiền',
    align: 'right',
    render: ({ kind, amount }) => formatCurrency(NEGATIVE_ADJUSTMENTS.includes(kind) ? -amount : amount),
  },
  {
    header: 'Trạng thái',
    render: ({ status, reviewNote }) => (
      <TwoLineText title={<ReviewStatusBadge status={status} />} description={reviewNote} />
    ),
  },
];
