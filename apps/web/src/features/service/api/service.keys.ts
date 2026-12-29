import { createQueryKeys } from '@/lib/create-query-keys';

export const cashSessionKeys = createQueryKeys('cash-session');
export const cashHistoryKeys = createQueryKeys('cash-history');
export const transferPaymentKeys = createQueryKeys('transfer-payments');
export const floorKeys = createQueryKeys('floor');
export const tableSessionKeys = createQueryKeys('table-sessions');
export const reservationKeys = createQueryKeys('reservations');
export const myReservationKeys = createQueryKeys('my-reservations');
export const customerKeys = createQueryKeys('customers');
export const customerLookupKeys = createQueryKeys('customer-lookup');
export const loyaltyKeys = createQueryKeys('loyalty');
export const voucherKeys = createQueryKeys('vouchers');
export const myVoucherKeys = createQueryKeys('my-vouchers');
export const promotionPreviewKeys = createQueryKeys('promotion-preview');
export const reviewKeys = createQueryKeys('order-reviews');
export const reviewSummaryKeys = createQueryKeys('review-summary');
export const complaintKeys = createQueryKeys('complaints');
export const taskKeys = createQueryKeys('tasks');
export const incidentKeys = createQueryKeys('incidents');
export const assetKeys = createQueryKeys('assets');
export const assetOptionKeys = createQueryKeys('asset-options');
export const expenseKeys = createQueryKeys('expenses');

export const ORDER_LINKED_KEYS = [
  cashSessionKeys,
  transferPaymentKeys,
  floorKeys,
  tableSessionKeys,
  loyaltyKeys,
  myVoucherKeys,
].map(({ all }) => all);

export const SERVICE_KEYS = [
  ...ORDER_LINKED_KEYS,
  ...[
    cashHistoryKeys,
    reservationKeys,
    myReservationKeys,
    customerKeys,
    customerLookupKeys,
    voucherKeys,
    reviewKeys,
    reviewSummaryKeys,
    complaintKeys,
    taskKeys,
    incidentKeys,
    assetKeys,
    assetOptionKeys,
    expenseKeys,
  ].map(({ all }) => all),
];
