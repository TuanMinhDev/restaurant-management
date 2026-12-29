import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { KitchenView } from '@/features/kitchen/components/kitchen-view';

export const metadata: Metadata = { title: 'Pha chế' };

export default function KitchenPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.KITCHEN_VIEW]}>
      <KitchenView />
    </AuthGuard>
  );
}
