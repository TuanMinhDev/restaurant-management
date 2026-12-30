'use client';

import { Drawer, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { formatCurrency } from '@restaurant/shared';
import { IconShoppingBag } from '@tabler/icons-react';
import { useCart } from '../hooks/use-cart';
import { CartSummary } from './cart-summary';
import classes from './mobile-cart-bar.module.css';

export function MobileCartBar({ isPinned }: { isPinned?: boolean }) {
  const { itemCount, subtotal } = useCart();
  const [isOpen, { open, close }] = useDisclosure();
  return (
    <>
      {itemCount > 0 && (
        <div className={classes.bar} data-pinned={isPinned || undefined}>
          <UnstyledButton className={classes.button} onClick={open} aria-label={`Xem giỏ hàng (${itemCount} món)`}>
            <span className={classes.icon} data-cart-target>
              <IconShoppingBag size={20} />
              <span key={itemCount} className={classes.count}>
                {itemCount}
              </span>
            </span>
            <span className={classes.label}>Xem giỏ hàng</span>
            <span key={subtotal} className={classes.amount}>
              {formatCurrency(subtotal)}
            </span>
          </UnstyledButton>
        </div>
      )}
      <Drawer
        opened={isOpen}
        onClose={close}
        position="bottom"
        size="85%"
        title="Giỏ hàng"
        classNames={{ content: classes.sheet }}
        closeButtonProps={{ 'aria-label': 'Đóng' }}
      >
        <CartSummary onCheckout={close} />
      </Drawer>
    </>
  );
}
