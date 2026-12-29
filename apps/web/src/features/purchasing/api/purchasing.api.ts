import type {
  DocumentQuery,
  InvoiceQuery,
  ItemPrices,
  Paginated,
  PayableSummary,
  PurchaseOrder,
  PurchaseOrderActionInput,
  PurchaseOrderInput,
  PurchaseOrderQuery,
  PurchaseRequest,
  PurchaseRequestInput,
  PurchaseSuggestion,
  ReviewInput,
  Supplier,
  SupplierDetail,
  SupplierInput,
  SupplierInvoice,
  SupplierItemInput,
  SupplierPaymentInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

const BASE = '/purchasing';

export const supplierApi = {
  list: () => http.get<Supplier[]>(`${BASE}/suppliers`),
  get: (id: number) => http.get<SupplierDetail>(`${BASE}/suppliers/${id}`),
  save: (id: number | null, input: SupplierInput) =>
    id ? http.put<Supplier>(`${BASE}/suppliers/${id}`, input) : http.post<Supplier>(`${BASE}/suppliers`, input),
  savePrice: (id: number, input: SupplierItemInput) => http.put(`${BASE}/suppliers/${id}/prices`, input),
  removePrice: (id: number, itemId: number) => http.delete(`${BASE}/suppliers/${id}/prices/${itemId}`),
  getItemPrices: (itemId: number) => http.get<ItemPrices>(`${BASE}/items/${itemId}/prices`),
};

export const purchaseApi = {
  listSuggestions: (warehouseId: number) => http.get<PurchaseSuggestion[]>(`${BASE}/suggestions`, { warehouseId }),
  listRequests: (query: DocumentQuery) => http.get<Paginated<PurchaseRequest>>(`${BASE}/requests`, query),
  createRequest: (input: PurchaseRequestInput) => http.post<{ id: number }>(`${BASE}/requests`, input),
  reviewRequest: (id: number, input: ReviewInput) => http.post(`${BASE}/requests/${id}/review`, input),
  listOrders: (query: PurchaseOrderQuery) => http.get<Paginated<PurchaseOrder>>(`${BASE}/orders`, query),
  createOrder: (input: PurchaseOrderInput) => http.post<{ id: number }>(`${BASE}/orders`, input),
  runOrderAction: (id: number, input: PurchaseOrderActionInput) => http.post(`${BASE}/orders/${id}/action`, input),
};

export const payableApi = {
  list: (query: InvoiceQuery) => http.get<Paginated<SupplierInvoice>>(`${BASE}/invoices`, query),
  getSummary: () => http.get<PayableSummary>(`${BASE}/invoices/summary`),
  pay: (id: number, input: SupplierPaymentInput) => http.post(`${BASE}/invoices/${id}/payments`, input),
};
