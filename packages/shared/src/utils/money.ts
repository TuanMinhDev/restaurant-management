export const formatCurrency = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value || 0)}đ`;

export const calculateLineTotal = (unitPrice: number, extraPrices: number[], quantity: number) =>
  (unitPrice + extraPrices.reduce((sum, price) => sum + price, 0)) * quantity;
