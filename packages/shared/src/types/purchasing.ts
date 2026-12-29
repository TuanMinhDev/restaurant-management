import type { PurchaseOrderStatus, PurchaseRequestStatus } from '../constants/inventory';
import type { PaymentMethod } from '../constants/orders';
import type { Reference } from './api';
import type { ItemReference } from './inventory';

export interface Supplier {
  id: number;
  code: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  paymentTermDays: number;
  note: string | null;
  isActive: boolean;
}

export interface SupplierPerformance {
  receiptCount: number;
  acceptedPercent: number | null;
  onTimePercent: number | null;
  purchasedValue: number;
  outstandingAmount: number;
}

export interface SupplierPrice {
  supplier: Reference;
  item: ItemReference;
  unitName: string;
  factor: number;
  price: number;
  unitCost: number;
  updatedAt: string;
}

export interface SupplierPriceChange {
  id: number;
  supplierName: string;
  unitName: string;
  price: number;
  unitCost: number;
  reference: string | null;
  createdAt: string;
}

export interface SupplierDetail extends Supplier {
  performance: SupplierPerformance;
  prices: SupplierPrice[];
}

export interface ItemPrices {
  current: SupplierPrice[];
  history: SupplierPriceChange[];
}

export interface PurchaseSuggestion {
  item: ItemReference;
  supplier: Reference | null;
  available: number;
  incoming: number;
  minQuantity: number;
  dailyUsage: number;
  daysLeft: number | null;
  suggestedQuantity: number;
}

export interface PurchaseRequest {
  id: number;
  code: string;
  warehouse: Reference;
  status: PurchaseRequestStatus;
  neededOn: string | null;
  reason: string;
  createdBy: Reference;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
  items: { item: ItemReference; quantity: number }[];
}

export interface PurchaseOrder {
  id: number;
  code: string;
  supplier: Reference;
  warehouse: Reference;
  request: { id: number; code: string } | null;
  status: PurchaseOrderStatus;
  expectedOn: string | null;
  isLate: boolean;
  total: number;
  note: string | null;
  cancelReason: string | null;
  createdBy: string;
  createdAt: string;
  items: {
    item: ItemReference;
    unitName: string;
    factor: number;
    quantity: number;
    receivedQuantity: number;
    unitPrice: number;
  }[];
}

export interface SupplierInvoice {
  id: number;
  supplier: Reference;
  receiptCode: string;
  invoiceNo: string | null;
  amount: number;
  paidAmount: number;
  issuedOn: string;
  dueOn: string;
  isOverdue: boolean;
  payments: {
    id: number;
    amount: number;
    method: PaymentMethod;
    paidOn: string;
    note: string | null;
    createdBy: string;
  }[];
}

export interface PayableSummary {
  outstandingAmount: number;
  overdueAmount: number;
  dueSoonAmount: number;
}
