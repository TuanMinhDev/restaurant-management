import type {
  AssetStatus,
  ExpenseCategory,
  IncidentKind,
  IncidentSeverity,
  IncidentStatus,
  MaintenanceKind,
  TaskPriority,
  TaskStatus,
} from '../constants/facility';
import type { PaymentMethod } from '../constants/orders';
import type { ReviewStatus } from '../constants/workforce';
import type { Reference } from './api';

export interface Task {
  id: number;
  branch: Reference;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: Reference | null;
  dueAt: string | null;
  isOverdue: boolean;
  completionNote: string | null;
  createdBy: Reference;
  completedAt: string | null;
  createdAt: string;
}

export interface Incident {
  id: number;
  branch: Reference;
  asset: Reference | null;
  kind: IncidentKind;
  severity: IncidentSeverity;
  title: string;
  description: string;
  occurredAt: string;
  status: IncidentStatus;
  reporter: Reference;
  assignee: Reference | null;
  resolution: string | null;
  resolvedAt: string | null;
}

export interface MaintenanceLog {
  id: number;
  kind: MaintenanceKind;
  performedOn: string;
  vendor: string | null;
  cost: number;
  note: string;
  createdBy: string;
}

export interface Asset {
  id: number;
  branch: Reference;
  code: string;
  name: string;
  groupName: string;
  serialNumber: string | null;
  purchasedOn: string | null;
  purchasePrice: number;
  warrantyUntil: string | null;
  status: AssetStatus;
  maintenanceDays: number | null;
  nextMaintenanceOn: string | null;
  isMaintenanceDue: boolean;
  maintenanceCost: number;
  note: string | null;
}

export interface AssetDetail extends Asset {
  maintenances: MaintenanceLog[];
  incidents: Pick<Incident, 'id' | 'title' | 'severity' | 'status' | 'occurredAt'>[];
}

export interface Expense {
  id: number;
  branch: Reference;
  category: ExpenseCategory;
  amount: number;
  spentOn: string;
  description: string;
  vendor: string | null;
  method: PaymentMethod;
  status: ReviewStatus;
  isFromCashSession: boolean;
  createdBy: Reference;
  reviewedBy: string | null;
  reviewNote: string | null;
}
