import { Select, type SelectProps } from '@mantine/core';
import { useItemOptions } from '../hooks/use-inventory';

interface ItemSelectProps extends Omit<SelectProps, 'data'> {
  allowedIds?: number[];
}

export function ItemSelect({ allowedIds, ...props }: ItemSelectProps) {
  const { data = [] } = useItemOptions();
  const items = allowedIds ? data.filter(({ id }) => allowedIds.includes(id)) : data;
  return (
    <Select
      searchable
      placeholder="Chọn mặt hàng"
      nothingFoundMessage="Không có mặt hàng này"
      data={items.map(({ id, code, name }) => ({ value: String(id), label: `${name} (${code})` }))}
      {...props}
    />
  );
}
