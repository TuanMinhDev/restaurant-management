'use client';

import { Button, Text } from '@mantine/core';
import type { MenuCategory } from '@restaurant/shared';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useOrderingBranch } from '@/features/branches/hooks/use-branches';
import { MobileCartBar } from '@/features/cart/components/mobile-cart-bar';
import { useCart } from '@/features/cart/hooks/use-cart';
import { countByProduct } from '@/features/cart/lib/cart-items';
import { MenuSectionList } from '@/features/menu/components/menu-section-list';
import { useBranchMenu } from '@/features/menu/hooks/use-menu';
import { useCartStore } from '@/stores/cart.store';
import { useFavoriteIds } from '../hooks/use-favorites';
import { FavoriteButton } from './favorite-button';

const HEADER_HEIGHT = 60;

function pickFavorites(menu: MenuCategory[], favoriteIds: number[]) {
  return menu
    .map((category) => ({ ...category, products: category.products.filter(({ id }) => favoriteIds.includes(id)) }))
    .filter(({ products }) => products.length > 0);
}

export function FavoritesView() {
  const { branch } = useOrderingBranch();
  const favorites = useFavoriteIds();
  const menuQuery = useBranchMenu(branch?.id ?? null);
  const addItem = useCartStore((state) => state.addItem);
  const quantities = countByProduct(useCart().lines);
  const favoriteIds = favorites.data ?? [];

  return (
    <>
      <PageHeader
        title="Món yêu thích"
        description="Bấm vào trái tim trên mỗi món để lưu lại, lần sau đặt cho nhanh."
      />
      <QueryState query={menuQuery}>
        {(menu) => {
          const categories = pickFavorites(menu, favoriteIds);
          const shownCount = categories.reduce((sum, { products }) => sum + products.length, 0);
          if (!branch || shownCount === 0) {
            return (
              <EmptyState
                title={favoriteIds.length ? 'Chi nhánh đang chọn không bán các món bạn đã lưu' : 'Bạn chưa lưu món nào'}
                action={
                  <Button component={Link} href={ROUTES.home}>
                    Xem thực đơn
                  </Button>
                }
              />
            );
          }
          return (
            <>
              {shownCount < favoriteIds.length && (
                <Text size="sm" c="dimmed" mb="sm">
                  {favoriteIds.length - shownCount} món đã lưu không bán ở {branch.name}.
                </Text>
              )}
              <MenuSectionList
                menu={categories}
                stickyTop={HEADER_HEIGHT}
                quantities={quantities}
                getProductHref={({ id }) => ROUTES.product(id)}
                renderAction={({ id, name }) => <FavoriteButton productId={id} productName={name} />}
                onAdd={(item) => addItem(branch.id, item)}
              />
            </>
          );
        }}
      </QueryState>
      <MobileCartBar />
    </>
  );
}
