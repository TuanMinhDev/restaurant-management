'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { WarehouseScope, WarehouseSelect } from '@/features/inventory/components/warehouse-select';
import { OrderPanel } from './order-panel';
import { PayablePanel } from './payable-panel';
import { RequestPanel } from './request-panel';
import { SuggestionPanel } from './suggestion-panel';
import { SupplierPanel } from './supplier-panel';

export function PurchasingView() {
  const { can } = usePermissions();
  const canManage = can(PERMISSIONS.PURCHASE_MANAGE);
  const canView = canManage || can(PERMISSIONS.PURCHASE_APPROVE);
  return (
    <>
      <PageHeader title="Mua hàng" actions={canView && <WarehouseSelect />} />
      <RouteTabs
        tabs={[
          {
            value: 'suggestions',
            label: 'Gợi ý mua',
            content: <WarehouseScope>{(id) => <SuggestionPanel warehouseId={id} />}</WarehouseScope>,
            isHidden: !canView,
          },
          {
            value: 'requests',
            label: 'Đề xuất',
            content: <WarehouseScope>{(id) => <RequestPanel warehouseId={id} />}</WarehouseScope>,
            isHidden: !canView,
          },
          {
            value: 'orders',
            label: 'Đơn đặt hàng',
            content: <WarehouseScope>{(id) => <OrderPanel warehouseId={id} />}</WarehouseScope>,
            isHidden: !canManage,
          },
          { value: 'suppliers', label: 'Nhà cung cấp', content: <SupplierPanel />, isHidden: !canView },
          {
            value: 'payables',
            label: 'Công nợ',
            content: <PayablePanel />,
            isHidden: !can(PERMISSIONS.PAYABLE_MANAGE),
          },
        ]}
      />
    </>
  );
}
