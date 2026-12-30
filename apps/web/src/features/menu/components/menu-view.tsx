'use client';

import { Box, Container, Group, Paper, ThemeIcon, Title } from '@mantine/core';
import { IconShoppingBag } from '@tabler/icons-react';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useOrderingBranch } from '@/features/branches/hooks/use-branches';
import { CartSummary } from '@/features/cart/components/cart-summary';
import { useCart } from '@/features/cart/hooks/use-cart';
import { countByProduct } from '@/features/cart/lib/cart-items';
import { MobileCartBar } from '@/features/cart/components/mobile-cart-bar';
import { FavoriteButton } from '@/features/favorites/components/favorite-button';
import { useCartStore } from '@/stores/cart.store';
import { useBranchMenu } from '../hooks/use-menu';
import { BranchBanner } from './branch-banner';
import { HomeHighlights } from './home-highlights';
import { MenuSectionList } from './menu-section-list';
import classes from './menu-view.module.css';

const HEADER_HEIGHT = 60;

export function MenuView() {
  const { query, branches, branch } = useOrderingBranch();
  const menuQuery = useBranchMenu(branch?.id ?? null);
  const addItem = useCartStore((state) => state.addItem);
  const { lines } = useCart();
  const quantities = countByProduct(lines);

  if (query.data?.length === 0) return <EmptyState title="Cửa hàng chưa mở chi nhánh nào" />;
  if (!branch) return <QueryState query={{ ...query, data: undefined }}>{() => null}</QueryState>;

  return (
    <>
      <BranchBanner branch={branch} branches={branches} />
      {menuQuery.data && <HomeHighlights menu={menuQuery.data} branch={branch} quantities={quantities} />}
      <Container size="xl" className={classes.layout}>
        <QueryState query={menuQuery}>
          {(menu) => (
            <MenuSectionList
              key={branch.id}
              menu={menu}
              stickyTop={HEADER_HEIGHT}
              quantities={quantities}
              getProductHref={({ id }) => ROUTES.product(id)}
              renderAction={({ id, name }) => <FavoriteButton productId={id} productName={name} />}
              onAdd={(item) => addItem(branch.id, item)}
            />
          )}
        </QueryState>
        <Box component="aside" className={classes.aside}>
          <Paper p="md" className={classes.cart}>
            <Group justify="space-between" mb={4}>
              <Title order={2} fz={22}>
                Giỏ hàng
              </Title>
              <ThemeIcon variant="light" size={38} radius="xl" data-cart-target>
                <IconShoppingBag size={20} />
              </ThemeIcon>
            </Group>
            <CartSummary />
          </Paper>
        </Box>
      </Container>
      <MobileCartBar />
    </>
  );
}
