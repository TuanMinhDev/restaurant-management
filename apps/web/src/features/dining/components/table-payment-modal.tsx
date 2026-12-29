import { Checkbox, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type PaymentMethod, type TableSession, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { PaymentMethodControl } from '@/components/ui/payment-method-control';
import { SummaryRow } from '@/components/ui/summary-row';
import { CashSessionNotice } from '@/features/cashier/components/cash-session-notice';
import { BenefitSummary } from '@/features/promotions/components/benefit-summary';
import { VoucherField } from '@/features/promotions/components/voucher-field';
import { useBenefits } from '@/features/promotions/hooks/use-benefits';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatTime } from '@/lib/format-date';
import { diningApi } from '../api/dining.api';

interface TablePaymentModalProps {
  session: TableSession;
  onClose: () => void;
}

export function TablePaymentModal({ session, onClose }: TablePaymentModalProps) {
  const unpaid = session.orders.filter(
    ({ paymentStatus, status }) => paymentStatus === 'UNPAID' && status !== 'CANCELLED',
  );
  const [selectedIds, setSelectedIds] = useState(() => unpaid.map(({ id }) => String(id)));
  const form = useForm<{ method: PaymentMethod; reference: string }>({
    initialValues: { method: 'CASH', reference: '' },
  });
  const selected = unpaid.filter(({ id }) => selectedIds.includes(String(id)));
  const subtotal = selected.reduce((sum, { total }) => sum + total, 0);
  const benefits = useBenefits({
    branchId: session.branchId,
    type: 'DINE_IN',
    subtotal,
    customerPhone: session.customer?.phone ?? null,
  });
  const pay = useServiceMutation({
    mutationFn: ({ method, reference }: { method: PaymentMethod; reference: string }) =>
      diningApi.pay(session.id, {
        method,
        reference,
        orderIds: selected.map(({ id }) => id),
        voucherCode: benefits.voucherCode,
        expectedTotal: benefits.total,
      }),
    successMessage: 'Đã ghi nhận thanh toán',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={`Thanh toán bàn ${session.table.name}`}
      submitLabel="Đã nhận đủ tiền"
      canSubmit={selected.length > 0 && !benefits.isBlocked}
      isSubmitting={pay.isPending}
      onSubmit={form.onSubmit((values) => pay.mutate(values))}
      onClose={onClose}
    >
      <Checkbox.Group label="Lượt gọi cần trả" value={selectedIds} onChange={setSelectedIds}>
        <Stack gap="xs" mt="xs">
          {unpaid.map(({ id, code, createdAt, total, itemsPreview }) => (
            <Checkbox
              key={id}
              value={String(id)}
              label={`${formatTime(createdAt)}, ${formatCurrency(total)}`}
              description={`${code}: ${itemsPreview}`}
            />
          ))}
        </Stack>
      </Checkbox.Group>
      <VoucherField benefits={benefits} />
      <PaymentMethodControl {...form.getInputProps('method')} />
      {form.values.method === 'CASH' ? (
        <CashSessionNotice branchId={session.branchId} />
      ) : (
        <TextInput label="Mã giao dịch" description="Không bắt buộc" {...form.getInputProps('reference')} />
      )}
      <Stack gap="xs">
        <BenefitSummary benefits={benefits} />
        <SummaryRow label="Khách trả" amount={benefits.total} isTotal />
      </Stack>
    </FormModal>
  );
}
