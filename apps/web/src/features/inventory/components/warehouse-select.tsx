import { Select } from '@mantine/core';
import { IconBuildingWarehouse } from '@tabler/icons-react';
import { Fragment, type ReactNode } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { toOptions } from '@/lib/to-options';
import { useWorkWarehouse } from '../hooks/use-inventory';

export function WarehouseSelect() {
  const { warehouses, warehouse, setWarehouseId } = useWorkWarehouse();
  return (
    <Select
      aria-label="Kho"
      placeholder="Chọn kho"
      leftSection={<IconBuildingWarehouse size={16} />}
      data={toOptions(warehouses)}
      value={warehouse ? String(warehouse.id) : null}
      onChange={(value) => setWarehouseId(value ? Number(value) : null)}
      allowDeselect={false}
      w={250}
    />
  );
}

export function WarehouseScope({ children }: { children: (warehouseId: number) => ReactNode }) {
  const { warehouse, isReady } = useWorkWarehouse();
  if (!isReady) return null;
  if (!warehouse) return <EmptyState title="Bạn chưa phụ trách kho nào" />;
  return <Fragment key={warehouse.id}>{children(warehouse.id)}</Fragment>;
}
