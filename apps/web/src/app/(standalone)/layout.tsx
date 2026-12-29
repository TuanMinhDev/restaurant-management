import { PERMISSIONS } from '@restaurant/shared';
import { type ReactNode, Suspense } from 'react';
import { AuthGuard } from '@/features/auth/components/auth-guard';

export default function StandaloneLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard permissions={[PERMISSIONS.ORDER_VIEW]}>
      <Suspense>{children}</Suspense>
    </AuthGuard>
  );
}
