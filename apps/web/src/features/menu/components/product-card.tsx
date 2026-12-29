import { Badge, Box, Text, UnstyledButton } from '@mantine/core';
import { type MenuItem, PRODUCT_LABEL_NAMES, formatCurrency } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { getDrinkStyle } from '../lib/drink-style';
import classes from './product-card.module.css';
import { ProductImage } from './product-image';

interface ProductCardProps {
  product: MenuItem;
  onSelect: (product: MenuItem) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const { name, description, price, label, imageUrl, isAvailable } = product;
  return (
    <UnstyledButton
      className={classes.card}
      disabled={!isAvailable}
      onClick={() => onSelect(product)}
      aria-label={`${name}, ${formatCurrency(price)}${isAvailable ? '' : ', tạm hết'}`}
    >
      <Box className={classes.media}>
        <div className={classes.picture} style={{ background: getDrinkStyle(name).background }}>
          <ProductImage name={name} imageUrl={imageUrl} />
        </div>
        {(!isAvailable || label) && (
          <Badge
            className={classes.badge}
            variant="filled"
            color={isAvailable ? 'white' : 'gray.7'}
            c={isAvailable ? 'pea.8' : 'white'}
          >
            {isAvailable && label ? PRODUCT_LABEL_NAMES[label] : 'Tạm hết'}
          </Badge>
        )}
      </Box>
      <Box className={classes.body}>
        <Text fw={600} lh={1.35}>
          {name}
        </Text>
        {description && (
          <Text size="xs" c="dimmed" lineClamp={2} mt={4} className={classes.description}>
            {description}
          </Text>
        )}
        <div className={classes.footer}>
          <Text ff="heading" fw={700} fz={20} lh={1} c="pea.8">
            {formatCurrency(price)}
          </Text>
          {isAvailable && (
            <span className={classes.add}>
              <IconPlus size={18} />
            </span>
          )}
        </div>
      </Box>
    </UnstyledButton>
  );
}
