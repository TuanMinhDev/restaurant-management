import { Box, Group, Stack, Text } from '@mantine/core';
import { formatCurrency } from '@restaurant/shared';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ProductImage } from '@/features/menu/components/product-image';
import type { CartLine } from '../lib/cart-items';
import { CartLineNote } from './cart-line-note';
import classes from './cart-line-list.module.css';

interface CartLineListProps {
  lines: CartLine[];
  onQuantityChange: (key: string, quantity: number) => void;
  onNoteChange: (key: string, note: string | null) => void;
}

export function CartLineList({ lines, onQuantityChange, onNoteChange }: CartLineListProps) {
  return (
    <Stack gap={0}>
      {lines.map((line) => (
        <Box key={line.key} className={classes.line}>
          <span className={classes.thumbnail}>
            <ProductImage imageUrl={line.imageUrl} />
          </span>
          <Box className={classes.detail}>
            <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
              <Text size="sm" fw={600}>
                {line.productName}
              </Text>
              <Text key={line.lineTotal} size="sm" fw={600} className={classes.amount}>
                {formatCurrency(line.lineTotal)}
              </Text>
            </Group>
            {line.optionNames.length > 0 && (
              <Text size="xs" c="dimmed">
                {line.optionNames.join(', ')}
              </Text>
            )}
            {line.problem && (
              <Text size="xs" c="red.8" fw={600}>
                {line.problem}
              </Text>
            )}
            <Box mt={8}>
              <QuantityStepper
                value={line.quantity}
                min={0}
                onChange={(quantity) => onQuantityChange(line.key, quantity)}
              />
            </Box>
            <CartLineNote
              productName={line.productName}
              note={line.note}
              onChange={(note) => onNoteChange(line.key, note)}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
