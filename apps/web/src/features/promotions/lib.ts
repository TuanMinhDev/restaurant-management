import { type Voucher, formatCurrency } from '@restaurant/shared';

export function getVoucherSummary({ kind, value, maxDiscount, minSubtotal }: Voucher) {
  const cap = maxDiscount ? `, tối đa ${formatCurrency(maxDiscount)}` : '';
  const discount = {
    PERCENT: `Giảm ${value}%${cap}`,
    AMOUNT: `Giảm ${formatCurrency(value)}`,
    FREE_SHIP: 'Miễn phí giao hàng',
  }[kind];
  return minSubtotal ? `${discount}, đơn từ ${formatCurrency(minSubtotal)}` : discount;
}
