import { Button, Group } from '@mantine/core';
import {
  type OrderDetail,
  type OrderStatus,
  PERMISSIONS,
  getNextStaffStatus,
  isBeforeCooking,
  isOrderClosed,
} from '@restaurant/shared';
import { useState } from 'react';
import { ReasonModal } from '@/components/ui/reason-modal';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { ComplaintFormModal } from '@/features/feedback/components/complaint-form-modal';
import { useCancelOrder, useRefundPayment, useUpdateOrderStatus } from '../hooks/use-order-actions';
import { PaymentModal } from './payment-modal';

const NEXT_ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Xác nhận đơn',
  PACKING: 'Bắt đầu đóng gói',
  READY: 'Đóng gói xong',
  DELIVERING: 'Bắt đầu giao',
  COMPLETED: 'Hoàn thành đơn',
};

type ActiveModal = 'payment' | 'cancel' | 'refund' | 'complaint' | null;

export function OrderActions({ order }: { order: OrderDetail }) {
  const { can } = usePermissions();
  const [modal, setModal] = useState<ActiveModal>(null);
  const closeModal = () => setModal(null);
  const updateStatus = useUpdateOrderStatus(order.id);
  const cancel = useCancelOrder(order.id, closeModal);
  const refund = useRefundPayment(order.id, closeModal);

  const isClosed = isOrderClosed(order.status);
  const isUnpaid = order.paymentStatus === 'UNPAID';
  const nextStatus = getNextStaffStatus(order.type, order.status);
  const canCancel =
    !isClosed &&
    can(PERMISSIONS.ORDER_CANCEL) &&
    (isBeforeCooking(order.status) || can(PERMISSIONS.ORDER_CANCEL_PREPARED));
  const canRefund = isClosed && order.paymentStatus === 'PAID' && can(PERMISSIONS.PAYMENT_REFUND);
  const needsPartner = nextStatus === 'DELIVERING' && !order.deliveryPartner;
  const needsPayment = nextStatus === 'COMPLETED' && isUnpaid;

  return (
    <>
      <Group gap="sm">
        {nextStatus && can(PERMISSIONS.ORDER_UPDATE) && !needsPayment && (
          <Button
            loading={updateStatus.isPending}
            disabled={needsPartner}
            onClick={() => updateStatus.mutate(nextStatus)}
          >
            {NEXT_ACTION_LABELS[nextStatus]}
          </Button>
        )}
        {!isClosed && isUnpaid && can(PERMISSIONS.PAYMENT_CONFIRM) && (
          <Button variant={needsPayment ? 'filled' : 'light'} onClick={() => setModal('payment')}>
            Thu tiền
          </Button>
        )}
        {canRefund && (
          <Button variant="light" onClick={() => setModal('refund')}>
            Hoàn tiền
          </Button>
        )}
        {canCancel && (
          <Button variant="subtle" color="red" onClick={() => setModal('cancel')}>
            Hủy đơn
          </Button>
        )}
        {can(PERMISSIONS.ORDER_CREATE) && (
          <Button variant="subtle" color="gray" onClick={() => setModal('complaint')}>
            Ghi khiếu nại
          </Button>
        )}
      </Group>
      {modal === 'complaint' && <ComplaintFormModal branchId={order.branch.id} order={order} onClose={closeModal} />}
      {modal === 'payment' && <PaymentModal order={order} onClose={closeModal} />}
      {modal === 'cancel' && (
        <ReasonModal
          title={`Hủy đơn ${order.code}`}
          description={order.paymentStatus === 'PAID' ? 'Đơn đã thu tiền, bạn cần hoàn tiền sau khi hủy.' : undefined}
          submitLabel="Hủy đơn"
          isSubmitting={cancel.isPending}
          onSubmit={cancel.mutate}
          onClose={closeModal}
        />
      )}
      {modal === 'refund' && (
        <ReasonModal
          title={`Hoàn tiền đơn ${order.code}`}
          description="Ghi nhận sau khi bạn đã trả tiền lại cho khách."
          submitLabel="Đã hoàn tiền"
          isSubmitting={refund.isPending}
          onSubmit={refund.mutate}
          onClose={closeModal}
        />
      )}
    </>
  );
}
