import { Select, type SelectProps } from '@mantine/core';
import { toOptions } from '@/lib/to-options';
import { useSuppliers } from '../hooks/use-purchasing';

export function SupplierSelect(props: Omit<SelectProps, 'data'>) {
  const { data = [] } = useSuppliers();
  return (
    <Select
      searchable
      placeholder="Chọn nhà cung cấp"
      data={toOptions(data.filter(({ id, isActive }) => isActive || String(id) === props.value))}
      {...props}
    />
  );
}
