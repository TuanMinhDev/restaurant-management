'use client';

import { Box, Container, Paper, Title } from '@mantine/core';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useOrderingBranch } from '@/features/branches/hooks/use-branches';
import { CartSummary } from '@/features/cart/components/cart-summary';
import { MobileCartBar } from '@/features/cart/components/mobile-cart-bar';
import { useCartStore } from '@/stores/cart.store';
import { useBranchMenu } from '../hooks/use-menu';
import { BranchBanner } from './branch-banner';
import { MenuSectionList } from './menu-section-list';
import classes from './menu-view.module.css';

const HEADER_HEIGHT = 60;

export function MenuView() {
  const { query, branches, branch } = useOrderingBranch();
  const menuQuery = useBranchMenu(branch?.id ?? null);
  const addItem = useCartStore((state) => state.addItem);

  if (query.data?.length === 0) return <EmptyState title="Cửa hàng chưa mở chi nhánh nào" />;
  if (!branch) return <QueryState query={{ ...query, data: undefined }}>{() => null}</QueryState>;

  return (
    <>
      <BranchBanner branch={branch} branches={branches} />
      <Container size="xl" className={classes.layout}>
        <QueryState query={menuQuery}>
          {(menu) => (
            <MenuSectionList
              key={branch.id}
              menu={menu}
              stickyTop={HEADER_HEIGHT}
              onAdd={(item) => addItem(branch.id, item)}
            />
          )}
        </QueryState>
        <Box component="aside" className={classes.aside}>
          <Paper p="md" className={classes.cart}>
            <Title order={2} fz={22}>
              Giỏ hàng
            </Title>
            <CartSummary />
          </Paper>
        </Box>
      </Container>
      <MobileCartBar />
    </>
  );
}
