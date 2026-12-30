import type { MenuItem } from '@restaurant/shared';
import { SheetModal } from '@/components/ui/sheet-modal';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { ProductDetail } from './product-detail';

interface ProductOptionsModalProps {
  product: MenuItem;
  onAdd: (item: Omit<CartItem, 'key'>) => void;
  onClose: () => void;
}

export function ProductOptionsModal({ product, onAdd, onClose }: ProductOptionsModalProps) {
  return (
    <SheetModal title={product.name} size={880} isTitleHidden onClose={onClose}>
      <ProductDetail product={product} onAdd={onAdd} onAdded={onClose} />
    </SheetModal>
  );
}
