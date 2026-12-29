import { Box, Group } from '@mantine/core';
import type { ReactNode } from 'react';
import { LineEditor } from '@/components/ui/line-editor';
import { QuantityInput } from '@/components/ui/quantity-input';
import { useItemOptions } from '../hooks/use-inventory';
import { findItem } from '../lib/items';
import { type ItemLine, createItemLine } from '../lib/lines';
import { ItemSelect } from './item-select';

export interface ItemLinesForm {
  values: { items: ItemLine[] };
  errors: Record<string, ReactNode>;
  getInputProps(path: string): object;
  insertListItem(path: 'items', item: ItemLine): void;
  removeListItem(path: 'items', index: number): void;
}

export function ItemLinesField({ form }: { form: ItemLinesForm }) {
  const { data: items = [] } = useItemOptions();
  return (
    <LineEditor
      label="Mặt hàng"
      lines={form.values.items}
      addLabel="Thêm mặt hàng"
      error={form.errors.items}
      onAdd={() => form.insertListItem('items', createItemLine())}
      onRemove={(index) => form.removeListItem('items', index)}
    >
      {({ itemId }, index) => (
        <Group gap="xs" align="flex-start">
          <Box flex="2 1 200px">
            <ItemSelect aria-label={`Mặt hàng ${index + 1}`} {...form.getInputProps(`items.${index}.itemId`)} />
          </Box>
          <Box flex="1 1 120px">
            <QuantityInput
              aria-label={`Số lượng ${index + 1}`}
              suffix={` ${findItem(items, itemId)?.unit ?? ''}`}
              {...form.getInputProps(`items.${index}.quantity`)}
            />
          </Box>
        </Group>
      )}
    </LineEditor>
  );
}
