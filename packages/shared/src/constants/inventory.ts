export const INVENTORY_KINDS = ['INGREDIENT', 'PACKAGING', 'RETAIL', 'SUPPLY', 'TOOL'] as const;
export const STOCK_MOVEMENTS = [
  'RECEIPT',
  'SALE',
  'REMAKE',
  'INTERNAL',
  'DAMAGED',
  'EXPIRED',
  'SUPPLIER_RETURN',
  'TRANSFER_OUT',
  'TRANSFER_IN',
  'STOCKTAKE',
] as const;
export const DOCUMENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export const STOCK_ISSUE_KINDS = ['INTERNAL', 'DAMAGED', 'EXPIRED', 'SUPPLIER_RETURN'] as const;
export const TRANSFER_STATUSES = ['REQUESTED', 'IN_TRANSIT', 'RECEIVED', 'REJECTED', 'CANCELLED'] as const;
export const STOCKTAKE_STATUSES = ['COUNTING', 'SUBMITTED', 'APPROVED', 'CANCELLED'] as const;
export const PURCHASE_REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'ORDERED'] as const;
export const PURCHASE_ORDER_STATUSES = ['ORDERED', 'CONFIRMED', 'PARTIAL', 'RECEIVED', 'CANCELLED'] as const;
export const STOCK_ALERTS = ['NEGATIVE', 'OUT', 'LOW', 'EXPIRED', 'EXPIRING', 'OVER'] as const;

export type InventoryKind = (typeof INVENTORY_KINDS)[number];
export type StockMovement = (typeof STOCK_MOVEMENTS)[number];
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];
export type StockIssueKind = (typeof STOCK_ISSUE_KINDS)[number];
export type TransferStatus = (typeof TRANSFER_STATUSES)[number];
export type StocktakeStatus = (typeof STOCKTAKE_STATUSES)[number];
export type PurchaseRequestStatus = (typeof PURCHASE_REQUEST_STATUSES)[number];
export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUSES)[number];
export type StockAlert = (typeof STOCK_ALERTS)[number];

export const EXPIRY_NOTICE_DAYS = 3;
export const USAGE_WINDOW_DAYS = 14;
export const RESTOCK_COVER_DAYS = 7;
export const SLOW_MOVING_DAYS = 30;

export const INVENTORY_KIND_LABELS: Record<InventoryKind, string> = {
  INGREDIENT: 'Nguyên liệu',
  PACKAGING: 'Bao bì',
  RETAIL: 'Hàng bán',
  SUPPLY: 'Vật tư',
  TOOL: 'Công cụ dụng cụ',
};

export const STOCK_MOVEMENT_LABELS: Record<StockMovement, string> = {
  RECEIPT: 'Nhập hàng',
  SALE: 'Chế biến món',
  REMAKE: 'Làm lại món',
  INTERNAL: 'Dùng nội bộ',
  DAMAGED: 'Hàng hỏng',
  EXPIRED: 'Hàng hết hạn',
  SUPPLIER_RETURN: 'Trả nhà cung cấp',
  TRANSFER_OUT: 'Chuyển kho đi',
  TRANSFER_IN: 'Chuyển kho đến',
  STOCKTAKE: 'Điều chỉnh kiểm kê',
};

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export const STOCK_ISSUE_KIND_LABELS: Record<StockIssueKind, string> = {
  INTERNAL: 'Dùng nội bộ',
  DAMAGED: 'Hàng hỏng',
  EXPIRED: 'Hàng hết hạn',
  SUPPLIER_RETURN: 'Trả nhà cung cấp',
};

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  REQUESTED: 'Chờ kho xuất',
  IN_TRANSIT: 'Đang vận chuyển',
  RECEIVED: 'Đã nhận',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
};

export const STOCKTAKE_STATUS_LABELS: Record<StocktakeStatus, string> = {
  COUNTING: 'Đang đếm',
  SUBMITTED: 'Chờ duyệt',
  APPROVED: 'Đã chốt',
  CANCELLED: 'Đã hủy',
};

export const PURCHASE_REQUEST_STATUS_LABELS: Record<PurchaseRequestStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  ORDERED: 'Đã đặt hàng',
};

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  ORDERED: 'Đã gửi đơn',
  CONFIRMED: 'Nhà cung cấp xác nhận',
  PARTIAL: 'Nhận một phần',
  RECEIVED: 'Đã nhận đủ',
  CANCELLED: 'Đã hủy',
};

export const STOCK_ALERT_LABELS: Record<StockAlert, string> = {
  NEGATIVE: 'Tồn âm',
  OUT: 'Hết hàng',
  LOW: 'Dưới định mức',
  EXPIRED: 'Có hàng hết hạn',
  EXPIRING: 'Sắp hết hạn',
  OVER: 'Vượt mức tối đa',
};

export const OPEN_PURCHASE_ORDER_STATUSES: PurchaseOrderStatus[] = ['ORDERED', 'CONFIRMED', 'PARTIAL'];
