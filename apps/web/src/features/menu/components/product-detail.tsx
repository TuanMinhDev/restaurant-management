import { Badge, Box, Button, Group, Text, Textarea, Title } from '@mantine/core';
import {
  type MenuItem,
  PRODUCT_LABEL_NAMES,
  calculateLineTotal,
  formatCurrency,
  getDefaultOptions,
} from '@restaurant/shared';
import { IconShoppingBagPlus } from '@tabler/icons-react';
import { type ReactNode, useRef, useState } from 'react';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { flyToCart } from '@/features/cart/lib/fly-to-cart';
import { OptionGroupField } from './option-group-field';
import classes from './product-detail.module.css';
import { ProductImage } from './product-image';

const NOTE_MAX_LENGTH = 255;

interface ProductDetailProps {
  product: MenuItem;
  isPage?: boolean;
  action?: ReactNode;
  onAdd: (item: Omit<CartItem, 'key'>) => void;
  onAdded?: () => void;
}

const getDefaultSelection = ({ optionGroups }: MenuItem): Record<number, number[]> =>
  Object.fromEntries(optionGroups.map((group) => [group.id, getDefaultOptions(group).map(({ id }) => id)]));

export function ProductDetail({ product, isPage, action, onAdd, onAdded }: ProductDetailProps) {
  const [selection, setSelection] = useState(() => getDefaultSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const photoRef = useRef<HTMLDivElement>(null);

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
    setQuantity(1);
    setNote('');
    onAdded?.();
  };

  return (
    <div className={classes.layout} data-page={isPage || undefined}>
      <Box ref={photoRef} className={classes.photo}>
        <ProductImage imageUrl={product.imageUrl} size={isPage ? 800 : undefined} />
        {action && <div className={classes.action}>{action}</div>}
      </Box>
      <div className={classes.detail}>
        <div>
          {isPage && product.label && (
            <Badge variant="filled" color="turmeric.3" c="black" mb="xs">
              {PRODUCT_LABEL_NAMES[product.label]}
            </Badge>
          )}
          <Title order={isPage ? 1 : 2} fz={isPage ? { base: 28, sm: 38 } : 24} lh={1.2}>
            {product.name}
          </Title>
          {product.description && (
            <Text size={isPage ? 'md' : 'sm'} c="dimmed" mt={6}>
              {product.description}
            </Text>
          )}
          {isPage && (
            <Text ff="heading" fw={700} fz={28} c="brand.7" mt="sm">
              {formatCurrency(product.price)}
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
            px="sm"
            disabled={!isComplete || !product.isAvailable}
            leftSection={<IconShoppingBagPlus size={20} />}
            onClick={submit}
          >
            {product.isAvailable ? 'Thêm' : 'Tạm hết'}
            {product.isAvailable && (
              <span key={total} className={classes.amount}>
                {formatCurrency(total)}
              </span>
            )}
          </Button>
        </Group>
      </div>
    </div>
  );
}
