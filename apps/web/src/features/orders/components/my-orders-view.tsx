'use client';

import { Button, Container, Pagination, Stack } from '@mantine/core';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useListParams } from '@/hooks/use-list-params';
import { useMyOrders } from '../hooks/use-orders';
import { OrderCard } from './order-card';

const NO_FILTERS = {};

export function MyOrdersView() {
  const { params, setPage } = useListParams(NO_FILTERS);
  const query = useMyOrders(params);
  return (
    <Container size="sm" py="xl">
      <PageHeader title="Đơn của tôi" />
      <QueryState query={query}>
        {({ items, total, page, pageSize }) =>
          total === 0 ? (
            <EmptyState
              title="Bạn chưa có đơn nào"
              action={
                <Button component={Link} href={ROUTES.home}>
                  Xem thực đơn
                </Button>
              }
            />
          ) : (
            <Stack>
              {items.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
              {total > pageSize && <Pagination total={Math.ceil(total / pageSize)} value={page} onChange={setPage} />}
            </Stack>
          )
        }
      </QueryState>
    </Container>
  );
}
