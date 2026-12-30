import { ActionIcon, Badge, Box, Text, UnstyledButton } from '@mantine/core';
import { type MenuItem, PRODUCT_LABEL_NAMES, formatCurrency } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import classes from './product-card.module.css';
import { ProductImage } from './product-image';

const STAGGER_MS = 45;
const STAGGER_LIMIT = 10;

interface ProductCardProps {
  product: MenuItem;
  index: number;
  quantity: number;
  href?: string;
  action?: ReactNode;
  onOpen: (product: MenuItem) => void;
  onQuickAdd: (product: MenuItem, source: HTMLElement) => void;
}

export function ProductCard({ product, index, quantity, href, action, onOpen, onQuickAdd }: ProductCardProps) {
  const { name, description, price, label, imageUrl, isAvailable } = product;
  const cardRef = useRef<HTMLElement>(null);
  const surface = {
    className: classes.surface,
    'aria-label': `${name}, ${formatCurrency(price)}${isAvailable ? '' : ', tạm hết'}`,
  };
  const content = (
    <>
      <Box className={classes.media}>
        <div className={classes.picture}>
          <ProductImage imageUrl={imageUrl} />
        </div>
        {(!isAvailable || label) && (
          <Badge
            className={classes.badge}
            variant="filled"
            color={isAvailable ? 'turmeric.3' : 'gray.7'}
            c={isAvailable ? 'black' : 'white'}
          >
            {isAvailable && label ? PRODUCT_LABEL_NAMES[label] : 'Tạm hết'}
          </Badge>
        )}
      </Box>
      <Box className={classes.body}>
        <Text fw={600} lh={1.35} className={classes.name}>
          {name}
        </Text>
        {description && (
          <Text size="xs" c="dimmed" lineClamp={2} mt={4} className={classes.description}>
            {description}
          </Text>
        )}
        <Text ff="heading" fw={700} fz={18} c="brand.7" className={classes.price}>
          {formatCurrency(price)}
        </Text>
      </Box>
    </>
  );
  return (
    <article
      ref={cardRef}
      className={classes.card}
      data-selected={quantity > 0 || undefined}
      data-action={Boolean(action) || undefined}
      data-unavailable={!isAvailable || undefined}
      style={{ '--delay': `${Math.min(index, STAGGER_LIMIT) * STAGGER_MS}ms` } as CSSProperties}
    >
      {href ? (
        <UnstyledButton component={Link} href={href} {...surface}>
          {content}
        </UnstyledButton>
      ) : (
        <UnstyledButton disabled={!isAvailable} onClick={() => onOpen(product)} {...surface}>
          {content}
        </UnstyledButton>
      )}
      {isAvailable && (
        <ActionIcon
          className={classes.add}
          size={40}
          radius="xl"
          aria-label={`${name}: thêm nhanh`}
          onClick={() => cardRef.current && onQuickAdd(product, cardRef.current)}
        >
          <IconPlus size={20} />
        </ActionIcon>
      )}
      {action && <div className={classes.action}>{action}</div>}
      {quantity > 0 && (
        <span key={quantity} className={classes.count} aria-label={`Đã chọn ${quantity}`}>
          {quantity}
        </span>
      )}
    </article>
  );
}
