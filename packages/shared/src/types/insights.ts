import type { AnomalyKind, AnomalySeverity, MenuClass, StaffingLevel } from '../constants/insights';

export interface ProductForecast {
  productId: number;
  productName: string;
  quantities: number[];
  total: number;
}

export interface IngredientForecast {
  itemId: number;
  itemName: string;
  unit: string;
  needed: number;
  onHand: number;
  shortage: number;
  runsOutOn: string | null;
}

export interface DemandForecast {
  dates: string[];
  weeksOfData: number;
  accuracy: number | null;
  products: ProductForecast[];
  ingredients: IngredientForecast[];
}

export interface MenuInsightItem {
  productId: number;
  productName: string;
  quantity: number;
  revenue: number;
  unitMargin: number;
  marginRate: number;
  hasCost: boolean;
  menuClass: MenuClass;
}

export interface MenuInsight {
  popularityThreshold: number;
  marginThreshold: number;
  items: MenuInsightItem[];
}

export interface StaffingShift {
  key: string;
  date: string;
  name: string;
  startTime: string;
  endTime: string;
  expectedOrders: number;
  peakHour: string;
  peakOrders: number;
  suggested: number;
  assigned: number;
  level: StaffingLevel;
}

export interface StaffingInsight {
  weeksOfData: number;
  hasSchedule: boolean;
  shifts: StaffingShift[];
}

export interface Anomaly {
  kind: AnomalyKind;
  severity: AnomalySeverity;
  detail: string;
  link: string;
}
