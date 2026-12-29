import type {
  BankTransferQuery,
  CashMovementInput,
  CashSession,
  CashSessionDetail,
  CashSessionQuery,
  CloseCashSessionInput,
  OpenCashSessionInput,
  Paginated,
  TransferPayment,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const cashierApi = {
  getCurrent: (branchId: number) => http.get<CashSessionDetail | null>('/cashier/session', { branchId }),
  open: (input: OpenCashSessionInput) => http.post<{ id: number }>('/cashier/session', input),
  addMovement: (branchId: number, input: CashMovementInput) =>
    http.post(`/cashier/session/movements?branchId=${branchId}`, input),
  close: (branchId: number, input: CloseCashSessionInput) =>
    http.post<{ difference: number }>(`/cashier/session/close?branchId=${branchId}`, input),
  list: (query: CashSessionQuery) => http.get<Paginated<CashSession>>('/cashier/sessions', query),
  get: (id: number) => http.get<CashSessionDetail>(`/cashier/sessions/${id}`),
  review: (id: number, note: string) => http.post(`/cashier/sessions/${id}/review`, { note }),
  listTransfers: (query: BankTransferQuery) => http.get<TransferPayment[]>('/cashier/transfers', query),
  reconcile: (id: number, isReconciled: boolean) => http.post(`/cashier/transfers/${id}/reconcile`, { isReconciled }),
};
