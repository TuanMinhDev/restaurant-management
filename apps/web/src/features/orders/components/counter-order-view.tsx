'use client';

import { Button } from '@mantine/core';
import { IconDeviceTv } from '@tabler/icons-react';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useBranchMenu } from '@/features/menu/hooks/use-menu';
import { CounterCheckout } from './counter-checkout';
import { OrderBuilder } from './order-builder';
import { type CompletedSale, OrderCreatedModal } from './order-created-modal';
import { PickupStrip } from './pickup-strip';

const HEADER_HEIGHT = 60;

export function CounterOrderView() {
  const { requiredBranch } = useWorkBranch();
  const query = useBranchMenu(requiredBranch?.id ?? null);
  const [sale, setSale] = useState<CompletedSale | null>(null);
  return (
    <>
      <PageHeader
        title="Bán tại quầy"
        actions={
          <>
            <WorkBranchSelect />
            <Button
              component={Link}
              href={ROUTES.queue}
              target="_blank"
              variant="default"
              leftSection={<IconDeviceTv size={16} />}
            >
              Màn hình gọi số
            </Button>
          </>
        }
      />
      {requiredBranch ? (
        <>
          <PickupStrip branchId={requiredBranch.id} />
          <QueryState query={query}>
            {(menu) => (
              <OrderBuilder key={requiredBranch.id} menu={menu} stickyTop={HEADER_HEIGHT}>
                {(cart, clear) => (
                  <CounterCheckout
                    branch={requiredBranch}
                    cart={cart}
                    onCreated={(created) => {
                      setSale(created);
                      clear();
                    }}
                  />
                )}
              </OrderBuilder>
            )}
          </QueryState>
        </>
      ) : (
        <EmptyState title="Bạn chưa được gán chi nhánh" />
      )}
      {sale && <OrderCreatedModal sale={sale} onClose={() => setSale(null)} />}
    </>
  );
}
