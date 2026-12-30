'use client';

import { Button, Container, Grid, Paper, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CurrentUser, type PublicBranch, checkoutFormSchema, getDeliveryFee } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { SummaryRow } from '@/components/ui/summary-row';
import { ROUTES } from '@/config/routes';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { DeliveryGoal } from '@/features/cart/components/delivery-goal';
import { CartLineList } from '@/features/cart/components/cart-line-list';
import { useCart } from '@/features/cart/hooks/use-cart';
import { toOrderItems } from '@/features/cart/lib/cart-items';
import { BenefitSummary } from '@/features/promotions/components/benefit-summary';
import { MyVoucherPicker } from '@/features/promotions/components/my-voucher-picker';
import { PointsField } from '@/features/promotions/components/points-field';
import { VoucherField } from '@/features/promotions/components/voucher-field';
import { useBenefits } from '@/features/promotions/hooks/use-benefits';
import { useMyLoyalty } from '@/features/promotions/hooks/use-promotions';
import { useCartStore } from '@/stores/cart.store';
import { orderApi } from '../api/order.api';
import { useChangeBranch } from '../hooks/use-change-branch';
import { usePlaceOrder } from '../hooks/use-place-order';
import { CheckoutFields, type CheckoutFormValues, canReceiveTransfer } from './checkout-fields';

interface CheckoutFormProps {
  user: CurrentUser;
  branch: PublicBranch;
  cart: ReturnType<typeof useCart>;
}

function CheckoutForm({ user, branch, cart }: CheckoutFormProps) {
  const router = useRouter();
  const form = useForm<CheckoutFormValues>({
    initialValues: {
      type: useCartStore.getState().fulfilment,
      paymentMethod: 'CASH',
      customerName: user.fullName,
      customerPhone: user.phone,
      deliveryAddress: '',
      note: '',
    },
    validate: zod4Resolver(checkoutFormSchema),
  });
  const placeOrder = usePlaceOrder({
    submit: orderApi.checkout,
    onFieldErrors: form.setErrors,
    onSuccess: ({ id }) => {
      router.push(ROUTES.order(id));
      cart.clear();
    },
  });

  const changeBranch = useChangeBranch(branch.id, (next) => {
    if (!canReceiveTransfer(next)) form.setFieldValue('paymentMethod', 'CASH');
  });

  const isDelivery = form.values.type === 'DELIVERY';
  const isBelowMinimum = isDelivery && cart.subtotal < branch.minDeliverySubtotal;
  const deliveryFee = isDelivery ? getDeliveryFee(branch, cart.subtotal) : 0;
  const { data: loyalty } = useMyLoyalty();
  const benefits = useBenefits({
    branchId: branch.id,
    type: form.values.type,
    subtotal: cart.subtotal,
    deliveryFee,
    customerPhone: null,
  });
  const isClosed = !branch.isOpen || !branch.isAcceptingOrders;
  const submit = form.onSubmit((values) =>
    placeOrder.mutate({
      ...values,
      branchId: branch.id,
      items: toOrderItems(cart.lines),
      voucherCode: benefits.voucherCode,
      pointsUsed: benefits.pointsUsed,
      expectedTotal: benefits.total,
    }),
  );

  return (
    <form onSubmit={submit} noValidate>
      <Grid gap="lg">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <CheckoutFields
            form={form}
            branch={branch}
            isChangingBranch={changeBranch.isPending || placeOrder.isPending}
            onBranchChange={changeBranch.mutate}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Paper p="md">
            <Stack gap="sm">
              <Title order={2} fz={18}>
                Đơn của bạn
              </Title>
              <CartLineList lines={cart.lines} onQuantityChange={cart.setQuantity} />
              {cart.hasProblem && (
                <Text size="sm" c="red.8">
                  {branch.name} không bán đủ các món này. Bỏ những món báo đỏ hoặc chọn chi nhánh khác.
                </Text>
              )}
              <VoucherField benefits={benefits} />
              <MyVoucherPicker benefits={benefits} />
              <PointsField benefits={benefits} balance={loyalty?.points ?? 0} />
              <SummaryRow label="Tạm tính" amount={cart.subtotal} />
              {isDelivery && <DeliveryGoal rules={branch} subtotal={cart.subtotal} />}
              {isDelivery && <SummaryRow label="Phí giao hàng" amount={deliveryFee} />}
              <BenefitSummary benefits={benefits} />
              <SummaryRow label="Tổng cộng" amount={benefits.total} isTotal />
              <Button
                type="submit"
                size="md"
                loading={placeOrder.isPending}
                disabled={cart.hasProblem || isClosed || isBelowMinimum || benefits.isBlocked || changeBranch.isPending}
              >
                {isClosed ? 'Chi nhánh chưa nhận đơn' : 'Đặt hàng'}
              </Button>
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>
    </form>
  );
}

export function CheckoutView() {
  const { data: user } = useCurrentUser();
  const cart = useCart();
  const isLoading = !user || !cart.isReady;
  return (
    <Container size="lg" py="xl">
      <PageHeader title="Đặt hàng" />
      {isLoading ? (
        <QueryState query={{ ...cart.menuQuery, data: undefined }}>{() => null}</QueryState>
      ) : cart.branch && cart.lines.length > 0 ? (
        <CheckoutForm user={user} branch={cart.branch} cart={cart} />
      ) : (
        <EmptyState
          title="Giỏ hàng trống"
          action={
            <Button component={Link} href={ROUTES.home}>
              Xem thực đơn
            </Button>
          }
        />
      )}
    </Container>
  );
}
