import type { OptionAvailabilityInput, ProductQuery } from '@restaurant/shared';
import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';

export const useBranchMenu = (branchId: number | null) =>
  useQuery({
    queryKey: menuKeys.branchMenu(branchId),
    queryFn: branchId === null ? skipToken : () => menuApi.getBranchMenu(branchId),
  });

export const useBranchProducts = (branchId: number | null) =>
  useQuery({
    queryKey: menuKeys.branchProducts(branchId),
    queryFn: branchId === null ? skipToken : () => menuApi.listBranchProducts(branchId),
  });

export const useBranchOptions = (branchId: number) =>
  useQuery({ queryKey: menuKeys.branchOptions(branchId), queryFn: () => menuApi.listBranchOptions(branchId) });

export const useCategories = () => useQuery({ queryKey: menuKeys.categories(), queryFn: menuApi.listCategories });

export const useProducts = (query: ProductQuery) =>
  useQuery({
    queryKey: menuKeys.products(query),
    queryFn: () => menuApi.listProducts(query),
    placeholderData: keepPreviousData,
  });

export const usePriceHistory = (productId: number) =>
  useQuery({ queryKey: menuKeys.priceHistory(productId), queryFn: () => menuApi.listPriceHistory(productId) });

export const useSetAvailability = (branchId: number) =>
  useApiMutation({
    mutationFn: ({ productId, isAvailable }: { productId: number; isAvailable: boolean }) =>
      menuApi.setAvailability(branchId, productId, isAvailable),
    invalidateKeys: [menuKeys.all],
  });

export const useSetOptionAvailability = (branchId: number) =>
  useApiMutation({
    mutationFn: (input: OptionAvailabilityInput) => menuApi.setOptionAvailability(branchId, input),
    invalidateKeys: [menuKeys.all],
  });
