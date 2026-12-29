import { SummaryRow } from '@/components/ui/summary-row';
import type { Benefits } from '../hooks/use-benefits';

export function BenefitSummary({ benefits: { preview } }: { benefits: Benefits }) {
  if (!preview) return null;
  return (
    <>
      {preview.discountAmount > 0 && <SummaryRow label="Giảm giá" amount={-preview.discountAmount} />}
      {preview.pointsDiscount > 0 && <SummaryRow label="Trừ điểm" amount={-preview.pointsDiscount} />}
    </>
  );
}
