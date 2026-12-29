import type { CashMovementKind, CashSessionStatus } from '../constants/cashier';
import type { ExpenseCategory } from '../constants/facility';
import type { Reference } from './api';

export interface CashTotals {
  cashSales: number;
  cashRefunds: number;
  transferSales: number;
  cashIn: number;
  cashOut: number;
  expectedCash: number;
  paymentCount: number;
}

export interface CashMovement {
  id: number;
  kind: CashMovementKind;
  amount: number;
  reason: string;
  expenseCategory: ExpenseCategory | null;
  createdBy: string;
  createdAt: string;
}

export interface CashSession {
  id: number;
  branch: Reference;
  cashier: Reference;
  status: CashSessionStatus;
  openingFloat: number;
  expectedCash: number | null;
  countedCash: number | null;
  difference: number | null;
  note: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  openedAt: string;
  closedAt: string | null;
}

export interface CashSessionDetail extends CashSession {
  totals: CashTotals;
  movements: CashMovement[];
}

export interface TransferPayment {
  id: number;
  orderId: number;
  orderCode: string;
  customerName: string;
  kind: 'CHARGE' | 'REFUND';
  amount: number;
  reference: string | null;
  receivedBy: string;
  reconciledBy: string | null;
  reconciledAt: string | null;
  createdAt: string;
}
