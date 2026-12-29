import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { RoleListView } from '@/features/roles/components/role-list-view';

export const metadata: Metadata = { title: 'Vai trò và quyền' };

export default function RolesPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.ROLE_MANAGE]}>
      <RoleListView />
    </AuthGuard>
  );
}
