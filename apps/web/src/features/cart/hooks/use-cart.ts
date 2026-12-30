import { useMemo } from 'react';
import { useOrderingBranch } from '@/features/branches/hooks/use-branches';
import { useBranchMenu } from '@/features/menu/hooks/use-menu';
import { selectBranchItems, useCartStore } from '@/stores/cart.store';
import { resolveCart } from '../lib/cart-items';

export function useCart() {
  const { branch, query: branchQuery, isReady } = useOrderingBranch();
  const branchId = branch?.id ?? null;
  const menuQuery = useBranchMenu(branchId);
  const items = useCartStore(selectBranchItems(branchId));
  const { setQuantity, setNote, clear } = useCartStore.getState();
  const cart = useMemo(() => resolveCart(items, menuQuery.data ?? []), [items, menuQuery.data]);

  return {
    ...cart,
    branch,
    branchQuery,
    menuQuery,
    isReady: isReady && (branchId === null || menuQuery.isSuccess),
    setQuantity: (key: string, quantity: number) => branchId !== null && setQuantity(branchId, key, quantity),
    setNote: (key: string, note: string | null) => branchId !== null && setNote(branchId, key, note),
    clear: () => branchId !== null && clear(branchId),
  };
}
