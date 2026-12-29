import { ATTENDANCE_REQUEST_LABELS, type AttendanceRequest } from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { formatClock } from '@/features/workforce/components/attendance-badges';
import { ShiftLabel } from '@/features/workforce/components/shift-label';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';

export const attendanceRequestColumns: Column<AttendanceRequest>[] = [
  { header: 'Ca', render: ({ shift }) => <ShiftLabel shift={shift} /> },
  {
    header: 'Yêu cầu',
    render: ({ kind, reason }) => <TwoLineText title={ATTENDANCE_REQUEST_LABELS[kind]} description={reason} />,
  },
  { header: 'Giờ vào', render: ({ checkInAt }) => (checkInAt ? formatClock(checkInAt) : '-') },
  { header: 'Giờ ra', render: ({ checkOutAt }) => (checkOutAt ? formatClock(checkOutAt) : '-') },
  {
    header: 'Trạng thái',
    render: ({ status, reviewNote }) => (
      <TwoLineText title={<ReviewStatusBadge status={status} />} description={reviewNote} />
    ),
  },
];
