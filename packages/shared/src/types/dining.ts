import type { ReservationStatus } from '../constants/dining';
import type { Reference } from './api';
import type { OrderDetail } from './orders';

export interface TableVisit {
  id: number;
  guests: number;
  customerName: string | null;
  openedAt: string;
  total: number;
  unpaidAmount: number;
  orderCount: number;
  cookingCount: number;
}

export interface FloorTable {
  id: number;
  areaId: number;
  name: string;
  seats: number;
  isActive: boolean;
  visit: TableVisit | null;
  nextReservation: { id: number; customerName: string; guests: number; startsAt: string } | null;
}

export interface FloorArea extends Reference {
  sortOrder: number;
  tables: FloorTable[];
}

export interface TableSession extends TableVisit {
  branchId: number;
  table: Reference;
  customer: (Reference & { phone: string }) | null;
  openedBy: string;
  orders: OrderDetail[];
}

export interface Reservation {
  id: number;
  branch: Reference;
  table: Reference | null;
  sessionId: number | null;
  customerName: string;
  customerPhone: string;
  guests: number;
  isWaitlist: boolean;
  startsAt: string;
  endsAt: string;
  status: ReservationStatus;
  note: string | null;
  cancelReason: string | null;
  createdAt: string;
}
