import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { MenuManagementView } from '@/features/menu/components/menu-management-view';

export const metadata: Metadata = { title: 'Thực đơn' };

export default function MenuPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.MENU_VIEW]}>
      <MenuManagementView />
    </AuthGuard>
  );
}
