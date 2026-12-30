import { Button, SegmentedControl, TextInput } from '@mantine/core';
import {
  type Branch,
  type DeliveryPartner,
  PERMISSIONS,
  type PaymentMethod,
  formatCurrency,
  getDeliveryFee,
} from '@restaurant/shared';
import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { PaymentMethodControl } from '@/components/ui/payment-method-control';
import { SummaryRow } from '@/components/ui/summary-row';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { DeliveryGoal } from '@/features/cart/components/delivery-goal';
import { type ResolvedCart, toOrderItems } from '@/features/cart/lib/cart-items';
import { CashSessionNotice } from '@/features/cashier/components/cash-session-notice';
import { useCustomerLookup } from '@/features/customers/hooks/use-customers';
import { BenefitSummary } from '@/features/promotions/components/benefit-summary';
import { useBenefits } from '@/features/promotions/hooks/use-benefits';
import { orderApi } from '../api/order.api';
import { usePlaceOrder } from '../hooks/use-place-order';
import { CashTenderField } from './cash-tender-field';
import { type CounterCustomer, CounterCustomerFields } from './counter-customer-fields';
import { DeliveryPartnerControl } from './delivery-partner-control';
import type { CompletedSale } from './order-created-modal';
import { TransferQr } from './transfer-qr';

type Service = 'IN_STORE' | 'TAKEAWAY' | 'DELIVERY';

const SERVICES = [
  { value: 'IN_STORE', label: 'Tại quán' },
  { value: 'TAKEAWAY', label: 'Mang đi' },
  { value: 'DELIVERY', label: 'Giao hàng' },
];

const NO_CUSTOMER: CounterCustomer = { name: '', phone: '', address: '' };

interface CounterCheckoutProps {
  branch: Branch;
  cart: ResolvedCart;
  onCreated: (sale: CompletedSale) => void;
}

export function CounterCheckout({ branch, cart, onCreated }: CounterCheckoutProps) {
  const { can } = usePermissions();
  const [service, setService] = useState<Service>('TAKEAWAY');
  const [deliveryPartner, setDeliveryPartner] = useState<DeliveryPartner>('GRAB');
  const [person, setPerson] = useState(NO_CUSTOMER);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [tendered, setTendered] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { data: customer } = useCustomerLookup(person.phone);

  const isDelivery = service === 'DELIVERY';
  const isCash = paymentMethod === 'CASH';
  const bankAccount =
    branch.bankName && branch.bankAccountNumber && branch.bankAccountName
      ? { bankName: branch.bankName, accountNumber: branch.bankAccountNumber, accountName: branch.bankAccountName }
      : null;
  const type = isDelivery ? 'DELIVERY' : 'COUNTER';
  const deliveryFee = isDelivery ? getDeliveryFee(branch, cart.subtotal) : 0;
  const benefits = useBenefits({
    branchId: branch.id,
    type,
    subtotal: cart.subtotal,
    deliveryFee,
    customerPhone: customer?.phone ?? null,
    isStaffOrder: true,
  });
  const { total } = benefits;
  const placeOrder = usePlaceOrder({
    submit: orderApi.createCounter,
    onFieldErrors: setErrors,
    onSuccess: (order) => onCreated({ order, change: isCash && tendered ? Math.max(tendered - total, 0) : 0 }),
  });

  const canCollect = can(PERMISSIONS.PAYMENT_CONFIRM);
  const collectsOnDelivery = isDelivery && isCash;
  const isShort = isCash && tendered !== null && tendered < total;
  const isBelowMinimum = isDelivery && cart.subtotal < branch.minDeliverySubtotal;
  const isBlocked = cart.hasProblem || benefits.isBlocked || isBelowMinimum;
  const submit = (isPaid: boolean) => {
    setErrors({});
    placeOrder.mutate({
      branchId: branch.id,
      type,
      deliveryPartner: isDelivery ? deliveryPartner : null,
      isPaid,
      isTakeaway: service !== 'IN_STORE',
      paymentMethod,
      customerName: customer?.name ?? person.name,
      customerPhone: person.phone,
      deliveryAddress: isDelivery ? person.address : null,
      voucherCode: benefits.voucherCode,
      pointsUsed: benefits.pointsUsed,
      note,
      items: toOrderItems(cart.lines),
      expectedTotal: total,
    });
  };
  const payLabel = isCash ? `Thu ${formatCurrency(total)} và tạo đơn` : `Đã nhận chuyển khoản ${formatCurrency(total)}`;
  const payLaterLabel = collectsOnDelivery ? 'Tạo đơn, thu khi giao' : 'Tạo đơn, thu tiền sau';
  const payButton = canCollect && (
    <Button
      size="md"
      variant={collectsOnDelivery ? 'default' : 'filled'}
      loading={placeOrder.isPending}
      disabled={isBlocked || isShort}
      onClick={() => submit(true)}
    >
      {payLabel}
    </Button>
  );

  return (
    <>
      <SegmentedControl
        fullWidth
        aria-label="Hình thức phục vụ"
        data={SERVICES}
        value={service}
        onChange={(value) => setService(value as Service)}
      />
      {isDelivery && (
        <DeliveryPartnerControl
          fullWidth
          value={deliveryPartner}
          onChange={(value) => setDeliveryPartner(value as DeliveryPartner)}
        />
      )}
      <CounterCustomerFields
        value={person}
        isDelivery={isDelivery}
        customer={customer}
        benefits={benefits}
        errors={errors}
        onChange={setPerson}
      />
      <TextInput
        aria-label="Ghi chú cho cả đơn"
        placeholder="Ghi chú cho cả đơn"
        value={note}
        onChange={(event) => setNote(event.currentTarget.value)}
      />
      <PaymentMethodControl value={paymentMethod} onChange={(value) => setPaymentMethod(value as PaymentMethod)} />
      {canCollect && isCash && !isDelivery && (
        <>
          <CashSessionNotice branchId={branch.id} />
          <CashTenderField total={total} value={tendered} onChange={setTendered} />
        </>
      )}
      {!isCash && bankAccount && total > 0 && (
        <TransferQr
          bankAccount={bankAccount}
          amount={total}
          content={`${BRAND.name} ${branch.code}`}
          note="Đưa mã này cho khách quét, kiểm tra tiền đã về rồi mới tạo đơn."
        />
      )}
      {isDelivery && <DeliveryGoal rules={branch} subtotal={cart.subtotal} />}
      {isDelivery && <SummaryRow label="Phí giao hàng" amount={deliveryFee} />}
      <BenefitSummary benefits={benefits} />
      <SummaryRow label="Tổng cộng" amount={total} isTotal />
      {!collectsOnDelivery && payButton}
      <Button
        size="md"
        variant={collectsOnDelivery || !canCollect ? 'filled' : 'default'}
        loading={placeOrder.isPending}
        disabled={isBlocked}
        onClick={() => submit(false)}
      >
        {payLaterLabel}
      </Button>
      {collectsOnDelivery && payButton}
    </>
  );
}
