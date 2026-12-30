import { Badge, Box, Group, Text, UnstyledButton } from '@mantine/core';
import { type RecipeSummary, formatCurrency, formatPercent } from '@restaurant/shared';
import { ProductImage } from '@/features/menu/components/product-image';
import classes from './recipe-card.module.css';

const LOW_MARGIN_PERCENT = 50;

function Figure({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="xs">
      <Text size="sm" c="dimmed" className={classes.figure}>
        {label}
      </Text>
      <Text size="sm" fw={600} c={color} className={classes.figure}>
        {value}
      </Text>
    </Group>
  );
}

interface RecipeCardProps {
  recipe: RecipeSummary;
  onSelect: () => void;
}

export function RecipeCard({ recipe, onSelect }: RecipeCardProps) {
  const { productName, imageUrl, price, cost, marginPercent } = recipe;
  const isLow = marginPercent !== null && marginPercent < LOW_MARGIN_PERCENT;
  return (
    <UnstyledButton className={classes.card} onClick={onSelect}>
      <Box className={classes.photo}>
        <ProductImage imageUrl={imageUrl} />
      </Box>
      <Box className={classes.body}>
        <Text fw={600} mb={6}>
          {productName}
        </Text>
        <Figure label="Giá bán" value={formatCurrency(price)} />
        {cost === null ? (
          <Badge color="turmeric" mt={6}>
            Chưa có công thức
          </Badge>
        ) : (
          <>
            <Figure label="Tiền nguyên liệu" value={formatCurrency(cost)} />
            <Figure
              label="Lãi gộp"
              value={`${formatCurrency(price - cost)} (${formatPercent(marginPercent ?? 0)})`}
              color={isLow ? 'red.7' : 'brand.7'}
            />
          </>
        )}
      </Box>
    </UnstyledButton>
  );
}
