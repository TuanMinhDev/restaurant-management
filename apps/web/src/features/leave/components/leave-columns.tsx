import { LEAVE_TYPE_LABELS, type LeaveRequest } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';
import { formatDay } from '@/lib/format-date';

export const leaveColumns: Column<LeaveRequest>[] = [
  {
    header: 'Loại nghỉ',
    render: ({ type, reason }) => <TwoLineText title={LEAVE_TYPE_LABELS[type]} description={reason} />,
  },
  {
    header: 'Thời gian',
    render: ({ startDate, endDate }) =>
      startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} - ${formatDay(endDate)}`,
  },
  {
    header: 'Trạng thái',
    render: ({ status, reviewNote }) => (
      <TwoLineText title={<ReviewStatusBadge status={status} />} description={reviewNote} />
    ),
  },
];
