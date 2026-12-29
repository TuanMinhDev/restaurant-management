import { type OvertimeRequest, formatMinutes } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { ShiftLabel } from '@/features/workforce/components/shift-label';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';

export const overtimeColumns: Column<OvertimeRequest>[] = [
  { header: 'Ca', render: ({ shift }) => <ShiftLabel shift={shift} /> },
  {
    header: 'Làm thêm',
    render: ({ minutes, reason }) => <TwoLineText title={formatMinutes(minutes)} description={reason} />,
  },
  {
    header: 'Trạng thái',
    render: ({ status, reviewNote }) => (
      <TwoLineText title={<ReviewStatusBadge status={status} />} description={reviewNote} />
    ),
  },
];
