import type { VoucherQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { loyaltyKeys, myVoucherKeys, voucherKeys } from '@/features/service/api/service.keys';
import { promotionApi } from '../api/promotion.api';

export const useMyLoyalty = (isEnabled = true) =>
  useQuery({ queryKey: loyaltyKeys.lists(), queryFn: promotionApi.getMyLoyalty, enabled: isEnabled });

export const useMyVouchers = () => useQuery({ queryKey: myVoucherKeys.lists(), queryFn: promotionApi.listMyVouchers });

export const useVouchers = (query: VoucherQuery) =>
  useQuery({
    queryKey: voucherKeys.list(query),
    queryFn: () => promotionApi.listVouchers(query),
    placeholderData: keepPreviousData,
  });
