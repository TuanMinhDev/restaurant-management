import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { AccountView } from '@/features/account/components/account-view';

export const metadata: Metadata = { title: 'Tài khoản' };

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountView />
    </AuthGuard>
  );
}
