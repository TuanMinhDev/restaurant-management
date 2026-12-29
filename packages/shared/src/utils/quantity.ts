const PRECISION = 1000;

const quantityFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });

export const roundQuantity = (value: number) => Math.round((value + Number.EPSILON) * PRECISION) / PRECISION;

export const formatQuantity = (value: number, unit?: string) =>
  unit ? `${quantityFormat.format(value)} ${unit}` : quantityFormat.format(value);

export const formatPercent = (value: number) =>
  `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value)}%`;
