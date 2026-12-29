import { type ReactNode, Suspense } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { AuthGuard } from '@/features/auth/components/auth-guard';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard requireStaff>
      <DashboardShell>
        <Suspense>{children}</Suspense>
      </DashboardShell>
    </AuthGuard>
  );
}
