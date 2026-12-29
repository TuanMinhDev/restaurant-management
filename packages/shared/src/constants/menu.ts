export const PRODUCT_LABELS = ['NEW', 'BEST_SELLER', 'RECOMMENDED'] as const;
export const PRODUCT_STATUSES = ['ACTIVE', 'HIDDEN'] as const;

export type ProductLabel = (typeof PRODUCT_LABELS)[number];
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_LABEL_NAMES: Record<ProductLabel, string> = {
  NEW: 'Món mới',
  BEST_SELLER: 'Bán chạy',
  RECOMMENDED: 'Đề xuất',
};
