import { Button, Drawer, Group, Rating, SimpleGrid, Stack, Text } from '@mantine/core';
import { COMPLAINT_KIND_LABELS, type CustomerDetail, PERMISSIONS, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { DetailField } from '@/components/ui/detail-field';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { ComplaintStatusBadge } from '@/features/feedback/components/complaint-status-badge';
import { OrderStatusBadge } from '@/features/orders/components/order-badges';
import { LoyaltyHistory } from '@/features/promotions/components/loyalty-history';
import { getVoucherSummary } from '@/features/promotions/lib';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { useCustomer } from '../hooks/use-customers';
import { CustomerNote } from './customer-note';
import { GiftVoucherModal } from './gift-voucher-modal';
import { PointAdjustmentModal } from './point-adjustment-modal';
import { TierBadge } from './tier-badge';

function CustomerContent({ customer }: { customer: CustomerDetail }) {
  const canManage = usePermissions().can(PERMISSIONS.CUSTOMER_MANAGE);
  const [modal, setModal] = useState<'points' | 'gift' | null>(null);
  const closeModal = () => setModal(null);
  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, xs: 3 }}>
        <DetailField label="Số điện thoại" value={customer.phone} />
        <DetailField label="Hạng" value={<TierBadge status={customer.tier} />} />
        <DetailField label="Điểm" value={String(customer.points)} />
        <DetailField label="Số đơn" value={String(customer.orderCount)} />
        <DetailField label="Chi tiêu một năm" value={formatCurrency(customer.yearlySpend)} />
        <DetailField
          label="Món hay gọi"
          value={customer.favoriteProducts.map(({ productName }) => productName).join(', ')}
        />
      </SimpleGrid>
      {canManage && (
        <Group gap="xs">
          <Button size="xs" variant="light" onClick={() => setModal('gift')}>
            Tặng mã giảm giá
          </Button>
          <Button size="xs" variant="default" onClick={() => setModal('points')}>
            Điều chỉnh điểm
          </Button>
        </Group>
      )}
      <CustomerNote customerId={customer.id} note={customer.note} canEdit={canManage} />
      <Section title="Đơn gần đây">
        <Stack gap="sm">
          {customer.orders.length === 0 && <Text size="sm">Chưa có đơn</Text>}
          {customer.orders.map((order) => (
            <Group key={order.id} justify="space-between" wrap="nowrap">
              <TwoLineText
                title={`${formatDateTime(order.createdAt)}, ${formatCurrency(order.total)}`}
                description={order.itemsPreview}
              />
              <OrderStatusBadge status={order.status} />
            </Group>
          ))}
        </Stack>
      </Section>
      {customer.vouchers.length > 0 && (
        <Section title="Mã đã tặng riêng">
          <Stack gap="sm">
            {customer.vouchers.map((voucher) => (
              <TwoLineText
                key={voucher.id}
                title={`${voucher.code}: ${getVoucherSummary(voucher)}`}
                description={voucher.usedCount > 0 ? 'Đã dùng' : `Hạn ${formatDay(voucher.endsOn)}`}
              />
            ))}
          </Stack>
        </Section>
      )}
      {customer.reviews.length > 0 && (
        <Section title="Đánh giá">
          <Stack gap="sm">
            {customer.reviews.map(({ id, rating, comment, orderCode }) => (
              <TwoLineText
                key={id}
                title={<Rating value={rating} readOnly size="sm" />}
                description={comment ? `${orderCode}: ${comment}` : orderCode}
              />
            ))}
          </Stack>
        </Section>
      )}
      {customer.complaints.length > 0 && (
        <Section title="Khiếu nại">
          <Stack gap="sm">
            {customer.complaints.map(({ id, kind, description, status }) => (
              <Group key={id} justify="space-between" wrap="nowrap">
                <TwoLineText title={COMPLAINT_KIND_LABELS[kind]} description={description} />
                <ComplaintStatusBadge status={status} />
              </Group>
            ))}
          </Stack>
        </Section>
      )}
      <Section title="Lịch sử điểm">
        <LoyaltyHistory entries={customer.loyalty} />
      </Section>
      {modal === 'points' && <PointAdjustmentModal customer={customer} onClose={closeModal} />}
      {modal === 'gift' && <GiftVoucherModal customerId={customer.id} onClose={closeModal} />}
    </Stack>
  );
}

export function CustomerDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const query = useCustomer(id);
  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size="lg"
      title={query.data?.name ?? 'Khách hàng'}
      closeButtonProps={{ 'aria-label': 'Đóng' }}
      styles={{ title: { fontWeight: 700 } }}
    >
      <QueryState query={query}>{(customer) => <CustomerContent customer={customer} />}</QueryState>
    </Drawer>
  );
}
