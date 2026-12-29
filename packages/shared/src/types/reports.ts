import type { ComplaintKind, LoyaltyTier } from '../constants/customers';
import type { ExpenseCategory } from '../constants/facility';
import type { DeliveryPartner, OrderType, PaymentMethod } from '../constants/orders';
import type { Reference } from './api';

export interface SalesFigures {
  orders: number;
  revenue: number;
}

export interface ProductSales {
  productName: string;
  categoryName: string;
  quantity: number;
  revenue: number;
  cost: number;
}

export interface SalesReport {
  summary: SalesFigures & {
    subtotal: number;
    discounts: number;
    deliveryFees: number;
    averageOrderValue: number;
    refunds: number;
    refundedAmount: number;
    cancelledOrders: number;
    cancelRate: number;
  };
  previous: SalesFigures;
  daily: (SalesFigures & { date: string })[];
  hourly: (SalesFigures & { hour: number })[];
  byType: (SalesFigures & { type: OrderType })[];
  byPartner: (SalesFigures & { partner: DeliveryPartner | null })[];
  byMethod: (SalesFigures & { method: PaymentMethod })[];
  byBranch: (SalesFigures & { branchName: string })[];
  byStaff: (SalesFigures & { staffName: string })[];
  products: ProductSales[];
}

export interface ProfitFigures {
  revenue: number;
  ingredientCost: number;
  grossProfit: number;
  stockLoss: number;
  payroll: number;
  expenses: number;
  netProfit: number;
}

export interface FinanceReport {
  current: ProfitFigures;
  previous: ProfitFigures;
  expensesByCategory: { category: ExpenseCategory; amount: number }[];
  branches: (ProfitFigures & { branch: Reference })[];
  missingPayrolls: string[];
  pendingExpenses: number;
}

export interface EmployeePerformance {
  employee: Reference;
  branchName: string;
  shifts: number;
  workedMinutes: number;
  lateCount: number;
  missingCount: number;
  overtimeMinutes: number;
  orders: number;
  revenue: number;
}

export interface WorkforceReport {
  workedMinutes: number;
  revenuePerHour: number;
  ordersPerHour: number;
  attendanceRate: number | null;
  punctualRate: number | null;
  employees: EmployeePerformance[];
}

export interface CustomerReport {
  newCustomers: number;
  buyingCustomers: number;
  returningCustomers: number;
  guestOrders: number;
  averageRating: number | null;
  reviewCount: number;
  voucherOrders: number;
  voucherDiscount: number;
  pointsEarned: number;
  pointsUsed: number;
  reservations: { total: number; seated: number; cancelled: number; noShow: number };
  complaints: { kind: ComplaintKind; count: number }[];
  topCustomers: (SalesFigures & { customer: Reference; tier: LoyaltyTier })[];
}
