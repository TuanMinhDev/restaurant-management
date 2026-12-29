import { Button, Group, Modal, Stack, Text, Textarea } from '@mantine/core';
import { type MenuItem, calculateLineTotal, formatCurrency, getDefaultOptions } from '@restaurant/shared';
import { useState } from 'react';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { OptionGroupField } from './option-group-field';

const NOTE_MAX_LENGTH = 255;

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

  const optionIds = Object.values(selection).flat();
  const extraPrices = product.optionGroups
    .flatMap(({ options }) => options)
    .filter(({ id }) => optionIds.includes(id))
    .map(({ extraPrice }) => extraPrice);
  const isComplete = product.optionGroups.every(({ id, minSelect }) => (selection[id]?.length ?? 0) >= minSelect);

  const submit = () => {
    onAdd({ productId: product.id, productName: product.name, optionIds, quantity, note: note.trim() || null });
    onClose();
  };

  return (
    <Modal opened onClose={onClose} title={product.name}>
      <Stack gap="lg">
        {product.description && (
          <Text size="sm" c="dimmed">
            {product.description}
          </Text>
        )}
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
        <Group justify="space-between" wrap="nowrap">
          <QuantityStepper value={quantity} onChange={setQuantity} size="lg" />
          <Button flex={1} disabled={!isComplete} onClick={submit}>
            Thêm {formatCurrency(calculateLineTotal(product.price, extraPrices, quantity))}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
