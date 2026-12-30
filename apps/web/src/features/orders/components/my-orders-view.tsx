'use client';

import { Button, Pagination, Stack, UnstyledButton } from '@mantine/core';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@restaurant/shared';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useListParams } from '@/hooks/use-list-params';
import { useMyOrders } from '../hooks/use-orders';
import { OrderCard } from './order-card';
import classes from './my-orders-view.module.css';

const FILTER_STATUSES: OrderStatus[] = ['PENDING', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED'];
const FILTERS: { status: OrderStatus | undefined; label: string }[] = [
  { status: undefined, label: 'Tất cả' },
  ...FILTER_STATUSES.map((status) => ({ status, label: ORDER_STATUS_LABELS[status] })),
];
const NO_FILTERS: { status?: OrderStatus } = {};

export function MyOrdersView() {
  const { params, filters, updateFilters, setPage } = useListParams(NO_FILTERS);
  const query = useMyOrders(params);
  return (
    <>
      <PageHeader title="Đơn của tôi" description="Theo dõi đơn đang làm và đặt lại những đơn cũ." />
      <div className={classes.filters} role="group" aria-label="Lọc theo trạng thái">
        {FILTERS.map(({ status, label }) => (
          <UnstyledButton
            key={label}
            className={classes.filter}
            aria-pressed={filters.status === status}
            data-active={filters.status === status || undefined}
            onClick={() => updateFilters({ status })}
          >
            {label}
          </UnstyledButton>
        ))}
      </div>
      <QueryState query={query}>
        {({ items, total, page, pageSize }) =>
          total === 0 ? (
            <EmptyState
              title={filters.status ? 'Không có đơn nào ở trạng thái này' : 'Bạn chưa có đơn nào'}
              action={
                <Button component={Link} href={ROUTES.home}>
                  Xem thực đơn
                </Button>
              }
            />
          ) : (
            <Stack gap="sm">
              {items.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
              {total > pageSize && <Pagination total={Math.ceil(total / pageSize)} value={page} onChange={setPage} />}
            </Stack>
          )
        }
      </QueryState>
    </>
  );
}
