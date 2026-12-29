import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useCartStore } from '@/stores/cart.store';
import { useWorkBranchStore } from '@/stores/work-branch.store';
import { branchApi } from '../api/branch.api';
import { branchKeys } from '../api/branch.keys';

const OPEN_STATUS_REFRESH_MS = 60_000;

export const usePublicBranches = () =>
  useQuery({ queryKey: branchKeys.public(), queryFn: branchApi.listPublic, refetchInterval: OPEN_STATUS_REFRESH_MS });

export const useBranches = () => useQuery({ queryKey: branchKeys.lists(), queryFn: branchApi.list });

export function useOrderingBranch() {
  const query = usePublicBranches();
  const isHydrated = useCartStore((state) => state.isHydrated);
  const branchId = useCartStore((state) => state.branchId);
  const branches = query.data ?? [];
  const branch = isHydrated ? (branches.find(({ id }) => id === branchId) ?? branches[0] ?? null) : null;
  return { query, branches, branch, isReady: isHydrated && query.isSuccess };
}

export function useWorkBranch() {
  const { data: user } = useCurrentUser();
  const { data: allBranches = [] } = useBranches();
  const { branchId: storedId, setBranchId } = useWorkBranchStore();
  const branches = allBranches.filter(({ status }) => status === 'ACTIVE');
  const selected = branches.find(({ id }) => id === storedId) ?? null;
  const canViewAll = Boolean(user?.hasAllBranches) || branches.length > 1;
  return {
    branches,
    canViewAll,
    selectedId: selected?.id ?? (canViewAll ? null : (branches[0]?.id ?? null)),
    requiredBranch: selected ?? branches[0] ?? null,
    setBranchId,
  };
}
