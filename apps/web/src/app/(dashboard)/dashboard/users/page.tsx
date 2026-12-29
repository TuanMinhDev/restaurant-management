import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { UserListView } from '@/features/users/components/user-list-view';

export const metadata: Metadata = { title: 'Tài khoản' };

export default function UsersPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.USER_VIEW]}>
      <UserListView />
    </AuthGuard>
  );
}
