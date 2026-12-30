import type { OrderDetail } from '@restaurant/shared';
import { TransferQr } from './transfer-qr';

export function BankTransferInfo({ order }: { order: OrderDetail }) {
  const isWaiting =
    order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'UNPAID' && order.status !== 'CANCELLED';
  if (!isWaiting || !order.bankAccount) return null;
  return (
    <TransferQr
      bankAccount={order.bankAccount}
      amount={order.total}
      content={order.code}
      note="Giữ nguyên nội dung chuyển khoản. Nhân viên sẽ xác nhận sau khi nhận được tiền."
    />
  );
}
