import type { PromotionPreviewInput } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { promotionPreviewKeys } from '@/features/service/api/service.keys';
import { ApiError } from '@/lib/http-client';
import { promotionApi } from '../api/promotion.api';

interface BenefitContext extends Pick<PromotionPreviewInput, 'branchId' | 'type' | 'subtotal' | 'customerPhone'> {
  deliveryFee?: number;
  isStaffOrder?: boolean;
}

const NO_BENEFITS = { voucherCode: null as string | null, pointsUsed: 0 };

export function useBenefits({ deliveryFee = 0, ...context }: BenefitContext) {
  const [benefits, setBenefits] = useState(NO_BENEFITS);
  const isActive = benefits.voucherCode !== null || benefits.pointsUsed > 0;
  const input = { ...context, ...benefits };
  const { data, error } = useQuery({
    queryKey: promotionPreviewKeys.list(input),
    queryFn: () => promotionApi.preview(input),
    enabled: isActive && context.subtotal > 0,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  const preview = isActive ? (data ?? null) : null;
  const fields = isActive && error instanceof ApiError ? error.fields : {};
  return {
    ...benefits,
    preview,
    voucherError: fields.voucherCode,
    pointsError: fields.pointsUsed,
    isBlocked: isActive && !preview,
    total: preview?.total ?? context.subtotal + deliveryFee,
    applyVoucher: (code: string | null) =>
      setBenefits((current) => ({ ...current, voucherCode: code?.trim().toUpperCase() || null })),
    setPoints: (pointsUsed: number) => setBenefits((current) => ({ ...current, pointsUsed })),
    clear: () => setBenefits(NO_BENEFITS),
  };
}

export type Benefits = ReturnType<typeof useBenefits>;
