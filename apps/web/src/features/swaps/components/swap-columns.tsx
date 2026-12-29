import type { ShiftSwap } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { ShiftLabel } from '@/features/workforce/components/shift-label';
import { SwapStatusBadge } from '@/features/workforce/components/status-badges';

export const swapColumns: Column<ShiftSwap>[] = [
  {
    header: 'Người xin đổi',
    render: ({ requester, reason }) => <TwoLineText title={requester.name} description={reason} />,
  },
  { header: 'Ca cần đổi', render: ({ source }) => <ShiftLabel shift={source} /> },
  { header: 'Đồng nghiệp', render: ({ coworker }) => coworker.name },
  { header: 'Nhận lại ca', render: ({ target }) => (target ? <ShiftLabel shift={target} /> : 'Làm thay') },
  {
    header: 'Trạng thái',
    render: ({ status, reviewNote }) => (
      <TwoLineText title={<SwapStatusBadge status={status} />} description={reviewNote} />
    ),
  },
];
