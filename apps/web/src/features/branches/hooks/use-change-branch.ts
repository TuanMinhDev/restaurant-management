import type { PublicBranch } from '@restaurant/shared';
import { useQueryClient } from '@tanstack/react-query';
import { menuApi } from '@/features/menu/api/menu.api';
import { menuKeys } from '@/features/menu/api/menu.keys';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { useCartStore } from '@/stores/cart.store';

export function useChangeBranch(currentId: number, onChanged?: (branch: PublicBranch) => void) {
  const queryClient = useQueryClient();
  return useApiMutation({
    mutationFn: ({ id }: PublicBranch) =>
      queryClient.fetchQuery({ queryKey: menuKeys.branchMenu(id), queryFn: () => menuApi.getBranchMenu(id) }),
    onSuccess: (_, branch) => {
      useCartStore.getState().moveToBranch(currentId, branch.id);
      onChanged?.(branch);
    },
  });
}
