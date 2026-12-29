interface DeliveryRules {
  deliveryFee: number;
  freeDeliverySubtotal: number | null;
}

export const getDeliveryFee = ({ deliveryFee, freeDeliverySubtotal }: DeliveryRules, subtotal: number) =>
  freeDeliverySubtotal !== null && subtotal >= freeDeliverySubtotal ? 0 : deliveryFee;
