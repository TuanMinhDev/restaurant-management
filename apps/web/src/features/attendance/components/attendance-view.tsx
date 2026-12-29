'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { TimesheetPanel } from '@/features/timesheets/components/timesheet-panel';
import { AttendanceReviewPanel } from './attendance-review-panel';
import { AttendanceSettingsPanel } from './attendance-settings-panel';
import { DailyAttendancePanel } from './daily-attendance-panel';

export function AttendanceView() {
  const { can } = usePermissions();
  const canView = can(PERMISSIONS.ATTENDANCE_VIEW);
  const canManage = can(PERMISSIONS.ATTENDANCE_MANAGE);
  return (
    <>
      <PageHeader title="Chấm công" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              {
                value: 'daily',
                label: 'Theo ngày',
                content: <DailyAttendancePanel branchId={branchId} />,
                isHidden: !canView,
              },
              {
                value: 'requests',
                label: 'Chờ duyệt',
                content: <AttendanceReviewPanel branchId={branchId} />,
                isHidden: !canManage,
              },
              {
                value: 'timesheet',
                label: 'Bảng công',
                content: <TimesheetPanel branchId={branchId} />,
                isHidden: !canView,
              },
              {
                value: 'settings',
                label: 'Mạng và quy định',
                content: <AttendanceSettingsPanel branchId={branchId} />,
                isHidden: !canManage,
              },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
