'use client';

import { Button, Drawer } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { formatCurrency } from '@restaurant/shared';
import { useCart } from '../hooks/use-cart';
import { CartSummary } from './cart-summary';
import classes from './mobile-cart-bar.module.css';

export function MobileCartBar() {
  const { itemCount, subtotal } = useCart();
  const [isOpen, { open, close }] = useDisclosure();
  return (
    <>
      {itemCount > 0 && (
        <div className={classes.bar}>
          <Button fullWidth size="md" justify="space-between" onClick={open} rightSection={formatCurrency(subtotal)}>
            Xem giỏ hàng ({itemCount} món)
          </Button>
        </div>
      )}
      <Drawer
        opened={isOpen}
        onClose={close}
        position="bottom"
        size="85%"
        title="Giỏ hàng"
        closeButtonProps={{ 'aria-label': 'Đóng' }}
      >
        <CartSummary onCheckout={close} />
      </Drawer>
    </>
  );
}
