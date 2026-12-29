import type {
  DocumentQuery,
  InventoryCategoryInput,
  InventoryItem,
  InventoryItemInput,
  InventoryItemQuery,
  Paginated,
  Reference,
  ReviewInput,
  StockIssue,
  StockIssueInput,
  StockLevel,
  StockLevelInput,
  StockLot,
  StockQuery,
  StockReceipt,
  StockReceiptInput,
  StockReport,
  StockReportQuery,
  StockSummary,
  StockTransaction,
  StockTransactionQuery,
  StockTransfer,
  StockTransferInput,
  StocktakeCountInput,
  StocktakeDetail,
  StocktakeInput,
  StocktakeQuery,
  StocktakeSummary,
  TransferLinesInput,
  TransferQuery,
  Warehouse,
  WarehouseInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

const BASE = '/inventory';

const save = <T>(path: string, id: number | null, input: unknown) =>
  id ? http.put<T>(`${BASE}${path}/${id}`, input) : http.post<T>(`${BASE}${path}`, input);

export const inventoryApi = {
  listCategories: () => http.get<Reference[]>(`${BASE}/categories`),
  saveCategory: (id: number | null, input: InventoryCategoryInput) => save<Reference>('/categories', id, input),
  listItems: (query: InventoryItemQuery) => http.get<Paginated<InventoryItem>>(`${BASE}/items`, query),
  listItemOptions: () => http.get<InventoryItem[]>(`${BASE}/items/options`),
  saveItem: (id: number | null, input: InventoryItemInput) => save<InventoryItem>('/items', id, input),
  listWarehouses: (isAll: boolean) => http.get<Warehouse[]>(`${BASE}/warehouses`, { isAll }),
  listWarehousePeople: (id: number) => http.get<Reference[]>(`${BASE}/warehouses/${id}/people`),
  saveWarehouse: (id: number | null, input: WarehouseInput) => save<Warehouse>('/warehouses', id, input),
};

export const stockApi = {
  list: (query: StockQuery) => http.get<Paginated<StockLevel>>(`${BASE}/stock`, query),
  getSummary: (warehouseId: number) => http.get<StockSummary>(`${BASE}/stock/summary`, { warehouseId }),
  listLots: (warehouseId: number, itemId: number) =>
    http.get<StockLot[]>(`${BASE}/stock/${warehouseId}/${itemId}/lots`),
  updateLevel: (warehouseId: number, itemId: number, input: StockLevelInput) =>
    http.put(`${BASE}/stock/${warehouseId}/${itemId}`, input),
  listTransactions: (query: StockTransactionQuery) =>
    http.get<Paginated<StockTransaction>>(`${BASE}/stock/transactions`, query),
  getReport: (query: StockReportQuery) => http.get<StockReport>(`${BASE}/stock/report`, query),
};

export const stockDocumentApi = {
  listReceipts: (query: DocumentQuery) => http.get<Paginated<StockReceipt>>(`${BASE}/receipts`, query),
  createReceipt: (input: StockReceiptInput) => http.post<{ id: number }>(`${BASE}/receipts`, input),
  reviewReceipt: (id: number, input: ReviewInput) => http.post(`${BASE}/receipts/${id}/review`, input),
  listIssues: (query: DocumentQuery) => http.get<Paginated<StockIssue>>(`${BASE}/issues`, query),
  createIssue: (input: StockIssueInput) => http.post<{ id: number }>(`${BASE}/issues`, input),
  reviewIssue: (id: number, input: ReviewInput) => http.post(`${BASE}/issues/${id}/review`, input),
  listTransfers: (query: TransferQuery) => http.get<Paginated<StockTransfer>>(`${BASE}/transfers`, query),
  createTransfer: (input: StockTransferInput) => http.post<{ id: number }>(`${BASE}/transfers`, input),
  shipTransfer: (id: number, input: TransferLinesInput) => http.post(`${BASE}/transfers/${id}/ship`, input),
  receiveTransfer: (id: number, input: TransferLinesInput) => http.post(`${BASE}/transfers/${id}/receive`, input),
  closeTransfer: (id: number, reason: string) => http.post(`${BASE}/transfers/${id}/close`, { reason }),
  listStocktakes: (query: StocktakeQuery) => http.get<Paginated<StocktakeSummary>>(`${BASE}/stocktakes`, query),
  getStocktake: (id: number) => http.get<StocktakeDetail>(`${BASE}/stocktakes/${id}`),
  createStocktake: (input: StocktakeInput) => http.post<{ id: number }>(`${BASE}/stocktakes`, input),
  saveCounts: (id: number, input: StocktakeCountInput) => http.put(`${BASE}/stocktakes/${id}/counts`, input),
  submitStocktake: (id: number) => http.post(`${BASE}/stocktakes/${id}/submit`),
  reviewStocktake: (id: number, input: ReviewInput) => http.post(`${BASE}/stocktakes/${id}/review`, input),
  cancelStocktake: (id: number, reason: string) => http.post(`${BASE}/stocktakes/${id}/cancel`, { reason }),
};
