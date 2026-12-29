'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { ItemPanel } from './item-panel';
import { StockPanel } from './stock-panel';
import { StockReportPanel } from './stock-report-panel';
import { TransactionPanel } from './transaction-panel';
import { WarehousePanel } from './warehouse-panel';
import { WarehouseScope, WarehouseSelect } from './warehouse-select';

export function InventoryView() {
  const canEditCatalog = usePermissions().can(PERMISSIONS.INVENTORY_CATALOG);
  return (
    <>
      <PageHeader title="Kho" actions={<WarehouseSelect />} />
      <RouteTabs
        tabs={[
          {
            value: 'stock',
            label: 'Tồn kho',
            content: <WarehouseScope>{(id) => <StockPanel warehouseId={id} />}</WarehouseScope>,
          },
          {
            value: 'transactions',
            label: 'Biến động',
            content: <WarehouseScope>{(id) => <TransactionPanel warehouseId={id} />}</WarehouseScope>,
          },
          {
            value: 'report',
            label: 'Nhập xuất tồn',
            content: <WarehouseScope>{(id) => <StockReportPanel warehouseId={id} />}</WarehouseScope>,
          },
          { value: 'items', label: 'Hàng hóa', content: <ItemPanel /> },
          { value: 'warehouses', label: 'Danh sách kho', content: <WarehousePanel />, isHidden: !canEditCatalog },
        ]}
      />
    </>
  );
}
