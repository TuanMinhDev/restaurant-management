import { Select, SimpleGrid, TextInput } from '@mantine/core';
import { DateInput } from '@/components/ui/date-input';
import { MoneyInput } from '@/components/ui/money-input';
import { QuantityInput } from '@/components/ui/quantity-input';
import { useItemOptions } from '../hooks/use-inventory';
import { findItem, getLargestUnit, getUnitNames } from '../lib/items';
import type { ReceiptLineValues } from '../lib/receipt-form';
import { ItemSelect } from './item-select';

interface ReceiptLineFieldsProps {
  line: ReceiptLineValues;
  allowedIds?: number[];
  getInputProps: (field: keyof ReceiptLineValues) => object;
  onChange: (changes: Partial<ReceiptLineValues>) => void;
}

export function ReceiptLineFields({ line, allowedIds, getInputProps, onChange }: ReceiptLineFieldsProps) {
  const { data: items = [] } = useItemOptions();
  const item = findItem(items, line.itemId);
  return (
    <>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
        <ItemSelect
          label="Mặt hàng"
          allowedIds={allowedIds}
          {...getInputProps('itemId')}
          onChange={(itemId) => onChange({ itemId, unitName: getLargestUnit(findItem(items, itemId)) })}
        />
        <Select label="Đơn vị" allowDeselect={false} data={getUnitNames(item)} {...getInputProps('unitName')} />
      </SimpleGrid>
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
        <QuantityInput
          label="Số nhận"
          {...getInputProps('receivedQuantity')}
          onChange={(value) => onChange({ receivedQuantity: Number(value), acceptedQuantity: Number(value) })}
        />
        <QuantityInput label="Số đạt" {...getInputProps('acceptedQuantity')} />
        <MoneyInput label={`Đơn giá/${line.unitName || 'đơn vị'}`} {...getInputProps('unitPrice')} />
        <TextInput label="Số lô" {...getInputProps('lotCode')} />
        <DateInput label={item?.tracksExpiry ? 'Hạn dùng (bắt buộc)' : 'Hạn dùng'} {...getInputProps('expiresOn')} />
        {line.acceptedQuantity < line.receivedQuantity && (
          <TextInput label="Lý do không đạt" {...getInputProps('note')} />
        )}
      </SimpleGrid>
    </>
  );
}
