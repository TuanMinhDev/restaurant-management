'use client';

import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { IssuePanel } from './issue-panel';
import { ReceiptPanel } from './receipt-panel';
import { StocktakePanel } from './stocktake-panel';
import { TransferPanel } from './transfer-panel';
import { WarehouseScope, WarehouseSelect } from './warehouse-select';

const PANELS = [
  { value: 'receipts', label: 'Nhập kho', Panel: ReceiptPanel },
  { value: 'issues', label: 'Xuất kho', Panel: IssuePanel },
  { value: 'transfers', label: 'Chuyển kho', Panel: TransferPanel },
  { value: 'stocktakes', label: 'Kiểm kê', Panel: StocktakePanel },
];

export function InventoryDocumentView() {
  return (
    <>
      <PageHeader title="Phiếu kho" actions={<WarehouseSelect />} />
      <RouteTabs
        tabs={PANELS.map(({ Panel, ...tab }) => ({
          ...tab,
          content: <WarehouseScope>{(id) => <Panel warehouseId={id} />}</WarehouseScope>,
        }))}
      />
    </>
  );
}
