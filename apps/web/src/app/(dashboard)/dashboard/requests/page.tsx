import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { RequestReviewView } from '@/features/workforce/components/request-review-view';

export const metadata: Metadata = { title: 'Duyệt yêu cầu' };

export default function RequestsPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.SCHEDULE_MANAGE, PERMISSIONS.LEAVE_REVIEW]}>
      <RequestReviewView />
    </AuthGuard>
  );
}
