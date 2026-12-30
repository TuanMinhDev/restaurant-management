import { Drawer, Modal } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type { MenuItem } from '@restaurant/shared';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { ProductDetail } from './product-detail';
import classes from './product-options-modal.module.css';

const MOBILE_QUERY = '(max-width: 47.99em)';

interface ProductOptionsModalProps {
  product: MenuItem;
  onAdd: (item: Omit<CartItem, 'key'>) => void;
  onClose: () => void;
}

export function ProductOptionsModal({ product, onAdd, onClose }: ProductOptionsModalProps) {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false });
  const content = <ProductDetail product={product} onAdd={onAdd} onAdded={onClose} />;
  return isMobile ? (
    <Drawer
      opened
      onClose={onClose}
      position="bottom"
      size="92%"
      title={product.name}
      classNames={{ content: classes.sheet }}
      closeButtonProps={{ 'aria-label': 'Đóng' }}
    >
      {content}
    </Drawer>
  ) : (
    <Modal opened onClose={onClose} title={product.name} size={880} classNames={{ title: classes.hiddenTitle }}>
      {content}
    </Modal>
  );
}
