import { type PublicBranch, formatCurrency } from '@restaurant/shared';

export function getBranchStatus({ isOpen, isAcceptingOrders, openTime }: PublicBranch) {
  if (!isOpen) return { label: `Mở cửa lúc ${openTime}`, color: 'gray', isActive: false };
  return isAcceptingOrders
    ? { label: 'Đang nhận đơn', color: 'leaf', isActive: true }
    : { label: 'Tạm ngừng nhận đơn', color: 'guava', isActive: false };
}

export function getDeliveryTerms(branch: PublicBranch) {
  const { deliveryFee, minDeliverySubtotal, freeDeliverySubtotal, deliveryArea } = branch;
  return [
    `Phí giao ${formatCurrency(deliveryFee)}`,
    minDeliverySubtotal > 0 && `đơn từ ${formatCurrency(minDeliverySubtotal)}`,
    freeDeliverySubtotal !== null && `miễn phí từ ${formatCurrency(freeDeliverySubtotal)}`,
    deliveryArea && `giao tới ${deliveryArea}`,
  ]
    .filter(Boolean)
    .join(', ');
}

export const getMapUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
