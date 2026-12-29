'use client';

import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { RouteTabs } from '@/components/ui/route-tabs';
import { TodayPanel } from '@/features/attendance/components/today-panel';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { MyLeavePanel } from '@/features/leave/components/my-leave-panel';
import { MyOvertimePanel } from '@/features/overtime/components/my-overtime-panel';
import { MySalaryPanel } from '@/features/payroll/components/my-salary-panel';
import { MyKpiPanel } from '@/features/performance/components/my-kpi-panel';
import { MySwapPanel } from '@/features/swaps/components/my-swap-panel';
import { MyTimesheetPanel } from '@/features/timesheets/components/my-timesheet-panel';
import { MySchedulePanel } from './my-schedule-panel';
import { RegistrationPanel } from './registration-panel';

const TABS = [
  { value: 'today', label: 'Hôm nay', content: <TodayPanel /> },
  { value: 'schedule', label: 'Lịch của tôi', content: <MySchedulePanel /> },
  { value: 'register', label: 'Đăng ký ca', content: <RegistrationPanel /> },
  { value: 'swap', label: 'Đổi ca', content: <MySwapPanel /> },
  { value: 'leave', label: 'Nghỉ phép', content: <MyLeavePanel /> },
  { value: 'timesheet', label: 'Bảng công', content: <MyTimesheetPanel /> },
  { value: 'overtime', label: 'Làm thêm', content: <MyOvertimePanel /> },
  { value: 'kpi', label: 'KPI', content: <MyKpiPanel /> },
  { value: 'salary', label: 'Lương', content: <MySalaryPanel /> },
];

export function MyWorkView() {
  const { data: user } = useCurrentUser();
  return (
    <>
      <PageHeader title="Việc của tôi" />
      {user?.branches.length ? <RouteTabs tabs={TABS} /> : <EmptyState title="Bạn chưa được gán chi nhánh" />}
    </>
  );
}
