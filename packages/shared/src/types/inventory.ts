import type {
  DocumentStatus,
  InventoryKind,
  StockAlert,
  StockIssueKind,
  StockMovement,
  StocktakeStatus,
  TransferStatus,
} from '../constants/inventory';
import type { Reference } from './api';
import type { OptionGroup } from './menu';

export interface ItemUnit {
  name: string;
  factor: number;
}

export interface InventoryItem {
  id: number;
  code: string;
  name: string;
  category: Reference;
  kind: InventoryKind;
  unit: string;
  units: ItemUnit[];
  referenceCost: number;
  tracksExpiry: boolean;
  defaultSupplier: Reference | null;
  isActive: boolean;
}

export interface ItemReference extends Reference {
  code: string;
  unit: string;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  branch: Reference | null;
  isSalesDefault: boolean;
  isActive: boolean;
  keepers: Reference[];
}

export interface StockLot {
  id: number;
  code: string | null;
  expiresOn: string | null;
  quantity: number;
  receivedAt: string;
}

export interface StockLevel {
  item: ItemReference;
  categoryName: string;
  quantity: number;
  reserved: number;
  available: number;
  incoming: number;
  averageCost: number;
  value: number;
  minQuantity: number;
  maxQuantity: number;
  location: string | null;
  nextExpiry: string | null;
  alerts: StockAlert[];
}

export interface StockSummary {
  value: number;
  itemCount: number;
  alertCounts: Record<StockAlert, number>;
}

export interface StockTransaction {
  id: number;
  item: ItemReference;
  movement: StockMovement;
  quantity: number;
  value: number;
  balanceAfter: number;
  reference: string;
  note: string | null;
  actor: string;
  createdAt: string;
}

interface StockDocument {
  id: number;
  code: string;
  warehouse: Reference;
  status: DocumentStatus;
  createdBy: Reference;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
}

export interface StockReceipt extends StockDocument {
  supplier: Reference | null;
  purchaseOrder: { id: number; code: string } | null;
  documentNo: string | null;
  extraCost: number;
  total: number;
  note: string | null;
  items: {
    item: ItemReference;
    unitName: string;
    factor: number;
    receivedQuantity: number;
    acceptedQuantity: number;
    unitPrice: number;
    lotCode: string | null;
    expiresOn: string | null;
    note: string | null;
  }[];
}

export interface StockIssue extends StockDocument {
  kind: StockIssueKind;
  supplier: Reference | null;
  recipient: string | null;
  reason: string;
  items: { item: ItemReference; lotId: number | null; quantity: number }[];
}

export interface StockTransfer {
  id: number;
  code: string;
  fromWarehouse: Reference;
  toWarehouse: Reference;
  status: TransferStatus;
  reason: string;
  closeNote: string | null;
  requestedBy: Reference;
  shippedBy: string | null;
  receivedBy: string | null;
  createdAt: string;
  shippedAt: string | null;
  receivedAt: string | null;
  canShip: boolean;
  canReceive: boolean;
  items: {
    item: ItemReference;
    requestedQuantity: number;
    shippedQuantity: number | null;
    receivedQuantity: number | null;
    unitCost: number;
  }[];
}

export interface StocktakeSummary {
  id: number;
  code: string;
  warehouse: Reference;
  categoryName: string | null;
  status: StocktakeStatus;
  assignee: Reference;
  createdBy: Reference;
  reviewedBy: string | null;
  note: string | null;
  reviewNote: string | null;
  itemCount: number;
  countedCount: number;
  varianceValue: number | null;
  createdAt: string;
  submittedAt: string | null;
}

export interface StocktakeDetail extends StocktakeSummary {
  items: {
    item: ItemReference;
    systemQuantity: number | null;
    countedQuantity: number | null;
    unitCost: number | null;
    reason: string | null;
  }[];
}

export interface RecipeLine {
  item: ItemReference;
  optionName: string | null;
  quantity: number;
  wastePercent: number;
  cost: number;
}

export interface RecipeSummary {
  productId: number;
  productName: string;
  imageUrl: string | null;
  categoryName: string;
  price: number;
  version: number | null;
  cost: number | null;
  marginPercent: number | null;
}

export interface RecipeVersion {
  version: number;
  isCurrent: boolean;
  note: string | null;
  createdBy: string;
  createdAt: string;
  items: RecipeLine[];
}

export interface RecipeSupply {
  item: ItemReference;
  units: ItemUnit[];
  unitCost: number;
  quantity: number;
}

export interface RecipeDetail extends RecipeSummary {
  optionNames: string[];
  optionGroups: OptionGroup[];
  versions: RecipeVersion[];
}

export interface StockReportRow {
  item: ItemReference;
  openingQuantity: number;
  receivedQuantity: number;
  soldQuantity: number;
  wastedQuantity: number;
  otherQuantity: number;
  adjustedQuantity: number;
  closingQuantity: number;
  closingValue: number;
}

export interface StockReport {
  rows: StockReportRow[];
  receivedValue: number;
  soldValue: number;
  wastedValue: number;
  adjustedValue: number;
  closingValue: number;
  slowMoving: { item: ItemReference; quantity: number; value: number; lastUsedAt: string | null }[];
  overused: { item: ItemReference; standardQuantity: number; excessQuantity: number; excessPercent: number }[];
}
