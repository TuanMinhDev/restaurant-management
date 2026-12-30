import type { ReactNode } from 'react';
import { AccountShell } from '@/features/account/components/account-shell';
import { AuthGuard } from '@/features/auth/components/auth-guard';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <AccountShell>{children}</AccountShell>
    </AuthGuard>
  );
}
