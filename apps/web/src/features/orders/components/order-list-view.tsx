'use client';

import { Button, Stack, Text } from '@mantine/core';
import { ORDER_STATUSES, type OrderSummary, PERMISSIONS, formatCurrency, getServiceLabel } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryParams } from '@/hooks/use-route';
import { PageHeader } from '@/components/layout/page-header';
import { type Column, DataTable } from '@/components/ui/data-table';
import { ROUTES } from '@/config/routes';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { useOrders } from '../hooks/use-orders';
import { OrderStatusBadge, PaymentStatusBadge } from './order-badges';
import { OrderDetailDrawer } from './order-detail-drawer';
import { type OrderFilterValues, OrderFilters } from './order-filters';

const columns: Column<OrderSummary>[] = [
  { header: 'Số', render: ({ queueNumber }) => queueNumber },
  {
    header: 'Đơn',
    render: ({ code, createdAt }) => (
      <Stack gap={0}>
        <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
          {code}
        </Text>
        <Text size="xs" c="dimmed">
          {formatDateTime(createdAt)}
        </Text>
      </Stack>
    ),
  },
  {
    header: 'Khách',
    render: ({ customerName, customerPhone }) => (
      <Stack gap={0}>
        <Text size="sm" miw={110}>
          {customerName}
        </Text>
        <Text size="xs" c="dimmed">
          {customerPhone}
        </Text>
      </Stack>
    ),
  },
  {
    header: 'Món',
    render: ({ itemsPreview }) => (
      <Text size="sm" lineClamp={2} maw={260}>
        {itemsPreview}
      </Text>
    ),
  },
  {
    header: 'Hình thức',
    render: (order) => (order.tableName ? `Bàn ${order.tableName}` : getServiceLabel(order)),
  },
  { header: 'Tổng', align: 'right', render: ({ total }) => formatCurrency(total) },
  { header: 'Thanh toán', render: ({ paymentStatus }) => <PaymentStatusBadge status={paymentStatus} /> },
  { header: 'Trạng thái', render: ({ status }) => <OrderStatusBadge status={status} /> },
];

export function OrderListView() {
  const router = useRouter();
  const searchParams = useQueryParams();
  const { can } = usePermissions();
  const { selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<OrderFilterValues>({
    status: ORDER_STATUSES.find((status) => status === searchParams.get('status')),
  });
  const query = useOrders({ ...params, branchId: selectedId ?? undefined });
  const orderId = Number(searchParams.get('orderId'));

  return (
    <>
      <PageHeader
        title="Đơn hàng"
        actions={
          can(PERMISSIONS.ORDER_CREATE) && (
            <Button component={Link} href={ROUTES.counter} leftSection={<IconPlus size={16} />}>
              Bán tại quầy
            </Button>
          )
        }
      />
      <OrderFilters filters={filters} onChange={updateFilters} />
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đơn phù hợp"
        onRowClick={({ id }) => router.push(ROUTES.dashboardOrder(id), { scroll: false })}
        onPageChange={setPage}
      />
      {Number.isInteger(orderId) && orderId > 0 && (
        <OrderDetailDrawer
          key={orderId}
          orderId={orderId}
          onClose={() => router.push(ROUTES.dashboardOrders, { scroll: false })}
        />
      )}
    </>
  );
}
