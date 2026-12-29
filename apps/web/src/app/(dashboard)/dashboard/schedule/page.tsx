import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { ScheduleView } from '@/features/schedule/components/schedule-view';

export const metadata: Metadata = { title: 'Xếp lịch' };

export default function SchedulePage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.SCHEDULE_MANAGE]}>
      <ScheduleView />
    </AuthGuard>
  );
}
