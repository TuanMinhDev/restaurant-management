import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { AttendanceView } from '@/features/attendance/components/attendance-view';

export const metadata: Metadata = { title: 'Chấm công' };

export default function AttendancePage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.ATTENDANCE_VIEW, PERMISSIONS.ATTENDANCE_MANAGE]}>
      <AttendanceView />
    </AuthGuard>
  );
}
