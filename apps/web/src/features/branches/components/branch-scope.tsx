import { Fragment, type ReactNode } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { useWorkBranch } from '../hooks/use-branches';

export function BranchScope({ children }: { children: (branchId: number) => ReactNode }) {
  const { requiredBranch } = useWorkBranch();
  if (!requiredBranch) return <EmptyState title="Bạn chưa được gán chi nhánh" />;
  return <Fragment key={requiredBranch.id}>{children(requiredBranch.id)}</Fragment>;
}
