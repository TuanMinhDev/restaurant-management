import { Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type OrderDetail, type PaymentMethod, formatCurrency } from '@restaurant/shared';
import { FormModal } from '@/components/ui/form-modal';
import { PaymentMethodControl } from '@/components/ui/payment-method-control';
import { CashSessionNotice } from '@/features/cashier/components/cash-session-notice';
import { useConfirmPayment } from '../hooks/use-order-actions';
import { TransferQr } from './transfer-qr';

interface PaymentFormValues {
  method: PaymentMethod;
  reference: string;
}

interface PaymentModalProps {
  order: Pick<OrderDetail, 'id' | 'code' | 'total' | 'paymentMethod' | 'branch'> &
    Partial<Pick<OrderDetail, 'bankAccount'>>;
  onClose: () => void;
}

export function PaymentModal({ order, onClose }: PaymentModalProps) {
  const form = useForm<PaymentFormValues>({ initialValues: { method: order.paymentMethod, reference: '' } });
  const confirm = useConfirmPayment(order.id, onClose);
  return (
    <FormModal
      title={`Thu tiền đơn ${order.code}`}
      submitLabel="Đã nhận đủ tiền"
      isSubmitting={confirm.isPending}
      onSubmit={form.onSubmit((values) => confirm.mutate(values))}
      onClose={onClose}
    >
      <Text fz={28} fw={800}>
        {formatCurrency(order.total)}
      </Text>
      <PaymentMethodControl {...form.getInputProps('method')} />
      {form.values.method === 'CASH' && <CashSessionNotice branchId={order.branch.id} />}
      {form.values.method === 'BANK_TRANSFER' && order.bankAccount && (
        <TransferQr
          bankAccount={order.bankAccount}
          amount={order.total}
          content={order.code}
          note="Đưa mã này cho khách quét, kiểm tra tiền đã về rồi mới bấm Đã nhận đủ tiền."
        />
      )}
      {form.values.method === 'BANK_TRANSFER' && (
        <TextInput label="Mã giao dịch" description="Không bắt buộc" {...form.getInputProps('reference')} />
      )}
    </FormModal>
  );
}
