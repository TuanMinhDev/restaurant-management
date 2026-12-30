import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { selectBranchItems, useCartStore } from '@/stores/cart.store';
import { branchApi } from '../api/branch.api';
import { branchKeys } from '../api/branch.keys';
import { buildBranchChoices } from '../lib/branch-choices';
import { usePublicBranches } from './use-branches';

const toOfferItems = (items: CartItem[]) =>
  items.map(({ productId, optionIds, quantity }) => ({ productId, optionIds, quantity, note: null }));

export function useBranchChoices(branchId: number) {
  const items = useCartStore(selectBranchItems(branchId));
  const { data: branches } = usePublicBranches();
  const offerItems = toOfferItems(items);
  const { data: offers, isPending } = useQuery({
    queryKey: branchKeys.offers(offerItems),
    queryFn: items.length > 0 ? () => branchApi.listOffers(offerItems) : skipToken,
    placeholderData: keepPreviousData,
  });
  const choices = useMemo(() => buildBranchChoices(branches ?? [], offers, items), [branches, offers, items]);
  return { choices, itemCount: items.length, isComparing: items.length > 0 && isPending };
}
