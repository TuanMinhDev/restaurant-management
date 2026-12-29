import { type InventoryItem, type PurchaseOrder, roundQuantity } from '@restaurant/shared';
import { createUuid } from '@/lib/create-uuid';

export type ReceiptLineValues = {
  key: string;
  itemId: string | null;
  unitName: string;
  receivedQuantity: number;
  acceptedQuantity: number;
  unitPrice: number;
  lotCode: string;
  expiresOn: string;
  note: string;
};

export type ReceiptFormValues = {
  warehouseId: number;
  supplierId: string | null;
  purchaseOrderId: number | null;
  documentNo: string;
  extraCost: number;
  note: string;
  items: ReceiptLineValues[];
};

const EMPTY_LINE = { lotCode: '', expiresOn: '', note: '' };

export const createReceiptLine = (item?: InventoryItem): ReceiptLineValues => ({
  ...EMPTY_LINE,
  key: createUuid(),
  itemId: item ? String(item.id) : null,
  unitName: item?.unit ?? '',
  receivedQuantity: 0,
  acceptedQuantity: 0,
  unitPrice: 0,
});

const toOrderLines = ({ items }: PurchaseOrder): ReceiptLineValues[] =>
  items
    .map((line) => ({ ...line, remaining: roundQuantity(line.quantity - line.receivedQuantity) }))
    .filter(({ remaining }) => remaining > 0)
    .map(({ item, unitName, unitPrice, remaining }) => ({
      ...EMPTY_LINE,
      key: createUuid(),
      itemId: String(item.id),
      unitName,
      receivedQuantity: remaining,
      acceptedQuantity: remaining,
      unitPrice,
    }));

export const getReceiptValues = (warehouseId: number, order?: PurchaseOrder): ReceiptFormValues => ({
  warehouseId: order?.warehouse.id ?? warehouseId,
  supplierId: order ? String(order.supplier.id) : null,
  purchaseOrderId: order?.id ?? null,
  documentNo: '',
  extraCost: 0,
  note: '',
  items: order ? toOrderLines(order) : [createReceiptLine()],
});

export const getReceiptTotal = ({ items, extraCost }: ReceiptFormValues) =>
  items.reduce((sum, line) => sum + Math.round((line.acceptedQuantity || 0) * (line.unitPrice || 0)), extraCost || 0);
