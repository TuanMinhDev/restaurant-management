import { Badge, Button, Group, Stack, ThemeIcon, Title, UnstyledButton } from '@mantine/core';
import { type MenuCategory, formatCurrency } from '@restaurant/shared';
import { IconCup, IconReceipt } from '@tabler/icons-react';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { CartLineList } from '@/features/cart/components/cart-line-list';
import {
  type CartItem,
  type ResolvedCart,
  addCartItem,
  countByProduct,
  resolveCart,
  updateCartItem,
  updateCartNote,
} from '@/features/cart/lib/cart-items';
import { MenuSectionList } from '@/features/menu/components/menu-section-list';
import classes from './order-builder.module.css';

interface OrderBuilderProps {
  menu: MenuCategory[];
  stickyTop: number;
  children: (cart: ResolvedCart, clear: () => void) => ReactNode;
}

export function OrderBuilder({ menu, stickyTop, children }: OrderBuilderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const ticketRef = useRef<HTMLElement>(null);
  const cart = useMemo(() => resolveCart(items, menu), [items, menu]);
  const clear = () => setItems([]);
  const isEmpty = cart.lines.length === 0;
  return (
    <div className={classes.layout}>
      <MenuSectionList
        menu={menu}
        stickyTop={stickyTop}
        quantities={countByProduct(items)}
        isCompact
        hasQuickAdd
        onAdd={(item) => setItems((current) => addCartItem(current, item))}
      />
      <aside
        ref={ticketRef}
        className={classes.ticket}
        style={{ top: stickyTop + 12, maxHeight: `calc(100dvh - ${stickyTop + 28}px)` }}
      >
        <Group justify="space-between" wrap="nowrap" className={classes.header}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon variant="light" size={38} radius="xl" data-cart-target>
              <IconReceipt size={20} />
            </ThemeIcon>
            <Title order={2} fz={18}>
              Đơn đang tạo
            </Title>
            {!isEmpty && <Badge key={cart.itemCount}>{cart.itemCount} món</Badge>}
          </Group>
          {!isEmpty && (
            <Button variant="subtle" color="red" size="compact-sm" style={{ flex: 'none' }} onClick={clear}>
              Xóa hết
            </Button>
          )}
        </Group>
        {isEmpty ? (
          <EmptyState
            title="Chưa chọn món"
            description="Bấm dấu cộng để thêm nhanh theo lựa chọn mặc định, bấm vào món để chọn size, đường, đá."
            picture={
              <ThemeIcon variant="light" size={64} radius="xl">
                <IconCup size={32} stroke={1.5} />
              </ThemeIcon>
            }
          />
        ) : (
          <Stack gap="sm" className={classes.body}>
            <CartLineList
              lines={cart.lines}
              onQuantityChange={(key, quantity) => setItems((current) => updateCartItem(current, key, quantity))}
              onNoteChange={(key, note) => setItems((current) => updateCartNote(current, key, note))}
            />
            {children(cart, clear)}
          </Stack>
        )}
      </aside>
      {!isEmpty && (
        <UnstyledButton
          className={classes.jump}
          onClick={() => ticketRef.current?.scrollIntoView({ behavior: 'smooth' })}
        >
          <span>Xem đơn ({cart.itemCount} món)</span>
          <span>{formatCurrency(cart.subtotal)}</span>
        </UnstyledButton>
      )}
    </div>
  );
}
