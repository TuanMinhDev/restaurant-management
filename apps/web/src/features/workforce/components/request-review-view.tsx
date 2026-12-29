'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { LeaveReviewPanel } from '@/features/leave/components/leave-review-panel';
import { OvertimeReviewPanel } from '@/features/overtime/components/overtime-review-panel';
import { SwapReviewPanel } from '@/features/swaps/components/swap-review-panel';

export function RequestReviewView() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader title="Duyệt yêu cầu" />
      <RouteTabs
        tabs={[
          { value: 'swap', label: 'Đổi ca', content: <SwapReviewPanel />, isHidden: !can(PERMISSIONS.SCHEDULE_MANAGE) },
          {
            value: 'leave',
            label: 'Nghỉ phép',
            content: <LeaveReviewPanel />,
            isHidden: !can(PERMISSIONS.LEAVE_REVIEW),
          },
          {
            value: 'overtime',
            label: 'Làm thêm',
            content: <OvertimeReviewPanel />,
            isHidden: !can(PERMISSIONS.ATTENDANCE_MANAGE),
          },
        ]}
      />
    </>
  );
}
