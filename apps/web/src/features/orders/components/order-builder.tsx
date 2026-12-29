import { Grid, Paper, Stack } from '@mantine/core';
import type { MenuCategory } from '@restaurant/shared';
import { type ReactNode, useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { CartLineList } from '@/features/cart/components/cart-line-list';
import {
  type CartItem,
  type ResolvedCart,
  addCartItem,
  resolveCart,
  updateCartItem,
} from '@/features/cart/lib/cart-items';
import { MenuSectionList } from '@/features/menu/components/menu-section-list';

interface OrderBuilderProps {
  menu: MenuCategory[];
  stickyTop: number;
  children: (cart: ResolvedCart, clear: () => void) => ReactNode;
}

export function OrderBuilder({ menu, stickyTop, children }: OrderBuilderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const cart = useMemo(() => resolveCart(items, menu), [items, menu]);
  return (
    <Grid gap="lg">
      <Grid.Col span={{ base: 12, md: 8 }}>
        <MenuSectionList
          menu={menu}
          stickyTop={stickyTop}
          onAdd={(item) => setItems((current) => addCartItem(current, item))}
        />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper p="md" pos="sticky" top={stickyTop + 12}>
          {cart.lines.length === 0 ? (
            <EmptyState title="Chưa chọn món" />
          ) : (
            <Stack gap="sm">
              <CartLineList
                lines={cart.lines}
                onQuantityChange={(key, quantity) => setItems((current) => updateCartItem(current, key, quantity))}
              />
              {children(cart, () => setItems([]))}
            </Stack>
          )}
        </Paper>
      </Grid.Col>
    </Grid>
  );
}
