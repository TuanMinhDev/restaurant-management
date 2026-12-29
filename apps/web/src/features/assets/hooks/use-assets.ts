import type { AssetQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { assetKeys, assetOptionKeys } from '@/features/service/api/service.keys';
import { assetApi } from '../api/asset.api';

export const useAssetOptions = (branchId: number) =>
  useQuery({ queryKey: assetOptionKeys.list({ branchId }), queryFn: () => assetApi.listOptions(branchId) });

export const useAssets = (query: AssetQuery) =>
  useQuery({
    queryKey: assetKeys.list(query),
    queryFn: () => assetApi.list(query),
    placeholderData: keepPreviousData,
  });

export const useAsset = (id: number) => useQuery({ queryKey: assetKeys.detail(id), queryFn: () => assetApi.get(id) });
