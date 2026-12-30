'use client';

import { Anchor, Button, Container, Group, Paper, Text, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { useOrderingBranch } from '@/features/branches/hooks/use-branches';
import { MobileCartBar } from '@/features/cart/components/mobile-cart-bar';
import { useCart } from '@/features/cart/hooks/use-cart';
import { countByProduct } from '@/features/cart/lib/cart-items';
import { FavoriteButton } from '@/features/favorites/components/favorite-button';
import { useCartStore } from '@/stores/cart.store';
import { useBranchMenu } from '../hooks/use-menu';
import { ProductCard } from './product-card';
import { ProductDetail } from './product-detail';
import classes from './product-detail-view.module.css';

const RELATED_LIMIT = 4;

export function ProductDetailView({ productId }: { productId: number }) {
  const router = useRouter();
  const { query, branch } = useOrderingBranch();
  const menuQuery = useBranchMenu(branch?.id ?? null);
  const addItem = useCartStore((state) => state.addItem);
  const quantities = countByProduct(useCart().lines);

  if (query.data?.length === 0) return <EmptyState title="Cửa hàng chưa mở chi nhánh nào" />;
  if (!branch) return <QueryState query={{ ...query, data: undefined }}>{() => null}</QueryState>;

  return (
    <Container size="lg" className={classes.page}>
      <QueryState query={menuQuery}>
        {(menu) => {
          const category = menu.find(({ products }) => products.some(({ id }) => id === productId));
          const product = category?.products.find(({ id }) => id === productId);
          if (!category || !product) {
            return (
              <EmptyState
                title="Chi nhánh đang chọn hiện không bán món này"
                action={
                  <Button component={Link} href={ROUTES.home}>
                    Xem thực đơn
                  </Button>
                }
              />
            );
          }
          const related = category.products.filter(({ id }) => id !== productId).slice(0, RELATED_LIMIT);
          return (
            <>
              <Group gap={8} mb="md">
                <Anchor component={Link} href={ROUTES.home} className={classes.back}>
                  <IconArrowLeft size={18} />
                  Thực đơn
                </Anchor>
                <Text c="dimmed">/ {category.name}</Text>
              </Group>
              <Paper p={{ base: 'md', sm: 'xl' }} className={classes.panel}>
                <ProductDetail
                  key={product.id}
                  product={product}
                  isPage
                  action={<FavoriteButton productId={product.id} productName={product.name} size={44} />}
                  onAdd={(item) => addItem(branch.id, item)}
                />
              </Paper>
              {related.length > 0 && (
                <section>
                  <Title order={2} fz={24} mt={40} mb="md">
                    Món khác trong nhóm {category.name}
                  </Title>
                  <div className={classes.grid}>
                    {related.map((item, index) => (
                      <ProductCard
                        key={item.id}
                        product={item}
                        index={index}
                        quantity={quantities[item.id] ?? 0}
                        href={ROUTES.product(item.id)}
                        action={<FavoriteButton productId={item.id} productName={item.name} />}
                        onOpen={() => undefined}
                        onQuickAdd={({ id }) => router.push(ROUTES.product(id))}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          );
        }}
      </QueryState>
      <MobileCartBar isPinned />
    </Container>
  );
}
