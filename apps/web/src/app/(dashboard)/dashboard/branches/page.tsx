import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { BranchListView } from '@/features/branches/components/branch-list-view';

export const metadata: Metadata = { title: 'Chi nhánh' };

export default function BranchesPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.BRANCH_VIEW]}>
      <BranchListView />
    </AuthGuard>
  );
}
