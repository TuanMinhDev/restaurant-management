import type {
  LoyaltySummary,
  ManagedVoucher,
  Paginated,
  PromotionPreview,
  PromotionPreviewInput,
  Voucher,
  VoucherInput,
  VoucherQuery,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const promotionApi = {
  getMyLoyalty: () => http.get<LoyaltySummary>('/promotions/loyalty/mine'),
  listMyVouchers: () => http.get<Voucher[]>('/promotions/vouchers/mine'),
  preview: (input: PromotionPreviewInput) => http.post<PromotionPreview>('/promotions/preview', input),
  listVouchers: (query: VoucherQuery) => http.get<Paginated<ManagedVoucher>>('/promotions/vouchers', query),
  createVoucher: (input: VoucherInput) => http.post<unknown>('/promotions/vouchers', input),
  updateVoucher: (id: number, input: VoucherInput) => http.put<unknown>(`/promotions/vouchers/${id}`, input),
};
