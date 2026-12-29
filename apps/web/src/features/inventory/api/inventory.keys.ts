import { createQueryKeys } from '@/lib/create-query-keys';

export const inventoryCategoryKeys = createQueryKeys('inventory-categories');
export const inventoryItemKeys = createQueryKeys('inventory-items');
export const itemOptionKeys = createQueryKeys('inventory-item-options');
export const warehouseKeys = createQueryKeys('warehouses');
export const warehousePeopleKeys = createQueryKeys('warehouse-people');
export const stockKeys = createQueryKeys('stock');
export const stockSummaryKeys = createQueryKeys('stock-summary');
export const stockLotKeys = createQueryKeys('stock-lots');
export const stockTransactionKeys = createQueryKeys('stock-transactions');
export const stockReportKeys = createQueryKeys('stock-report');
export const receiptKeys = createQueryKeys('stock-receipts');
export const issueKeys = createQueryKeys('stock-issues');
export const transferKeys = createQueryKeys('stock-transfers');
export const stocktakeKeys = createQueryKeys('stocktakes');
export const recipeKeys = createQueryKeys('recipes');
export const recipeSupplyKeys = createQueryKeys('recipe-supplies');
export const supplierKeys = createQueryKeys('suppliers');
export const itemPriceKeys = createQueryKeys('item-prices');
export const suggestionKeys = createQueryKeys('purchase-suggestions');
export const purchaseRequestKeys = createQueryKeys('purchase-requests');
export const purchaseOrderKeys = createQueryKeys('purchase-orders');
export const invoiceKeys = createQueryKeys('supplier-invoices');
export const payableSummaryKeys = createQueryKeys('payable-summary');

export const INVENTORY_KEYS = [
  inventoryCategoryKeys,
  inventoryItemKeys,
  itemOptionKeys,
  warehouseKeys,
  warehousePeopleKeys,
  stockKeys,
  stockSummaryKeys,
  stockLotKeys,
  stockTransactionKeys,
  stockReportKeys,
  receiptKeys,
  issueKeys,
  transferKeys,
  stocktakeKeys,
  recipeKeys,
  recipeSupplyKeys,
  supplierKeys,
  itemPriceKeys,
  suggestionKeys,
  purchaseRequestKeys,
  purchaseOrderKeys,
  invoiceKeys,
  payableSummaryKeys,
].map(({ all }) => all);
