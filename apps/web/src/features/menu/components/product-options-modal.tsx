import { Box, Button, Drawer, Group, Modal, Text, Textarea, Title } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { type MenuItem, calculateLineTotal, formatCurrency, getDefaultOptions } from '@restaurant/shared';
import { IconShoppingBagPlus } from '@tabler/icons-react';
import { useRef, useState } from 'react';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { flyToCart } from '@/features/cart/lib/fly-to-cart';
import { OptionGroupField } from './option-group-field';
import { ProductImage } from './product-image';
import classes from './product-options-modal.module.css';

const NOTE_MAX_LENGTH = 255;
const MOBILE_QUERY = '(max-width: 47.99em)';

interface ProductOptionsModalProps {
  product: MenuItem;
  onAdd: (item: Omit<CartItem, 'key'>) => void;
  onClose: () => void;
}

const getDefaultSelection = ({ optionGroups }: MenuItem): Record<number, number[]> =>
  Object.fromEntries(optionGroups.map((group) => [group.id, getDefaultOptions(group).map(({ id }) => id)]));

export function ProductOptionsModal({ product, onAdd, onClose }: ProductOptionsModalProps) {
  const [selection, setSelection] = useState(() => getDefaultSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const photoRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false });

  const optionIds = Object.values(selection).flat();
  const extraPrices = product.optionGroups
    .flatMap(({ options }) => options)
    .filter(({ id }) => optionIds.includes(id))
    .map(({ extraPrice }) => extraPrice);
  const isComplete = product.optionGroups.every(({ id, minSelect }) => (selection[id]?.length ?? 0) >= minSelect);
  const total = calculateLineTotal(product.price, extraPrices, quantity);

  const submit = () => {
    onAdd({ productId: product.id, productName: product.name, optionIds, quantity, note: note.trim() || null });
    flyToCart(photoRef.current);
    onClose();
  };

  const content = (
    <div className={classes.layout}>
      <Box ref={photoRef} className={classes.photo}>
        <ProductImage name={product.name} imageUrl={product.imageUrl} />
      </Box>
      <div className={classes.detail}>
        <div>
          <Title order={2} fz={24} lh={1.2}>
            {product.name}
          </Title>
          {product.description && (
            <Text size="sm" c="dimmed" mt={6}>
              {product.description}
            </Text>
          )}
        </div>
        {product.optionGroups.map((group) => (
          <OptionGroupField
            key={group.id}
            group={group}
            selectedIds={selection[group.id] ?? []}
            onChange={(ids) => setSelection((current) => ({ ...current, [group.id]: ids }))}
          />
        ))}
        <Textarea
          label="Ghi chú cho món này"
          placeholder="Ví dụ: để riêng sữa"
          autosize
          minRows={2}
          maxLength={NOTE_MAX_LENGTH}
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
        <Group wrap="nowrap" className={classes.footer}>
          <QuantityStepper value={quantity} onChange={setQuantity} size="lg" />
          <Button
            flex={1}
            size="lg"
            disabled={!isComplete}
            leftSection={<IconShoppingBagPlus size={20} />}
            onClick={submit}
          >
            Thêm{' '}
            <span key={total} className={classes.amount}>
              {formatCurrency(total)}
            </span>
          </Button>
        </Group>
      </div>
    </div>
  );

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
