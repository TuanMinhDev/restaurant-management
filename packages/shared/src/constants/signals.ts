export const SIGNALS = {
  MENU: 'menu',
  INBOX: 'inbox',
  ACCESS: 'access',
  BRANCH_ORDERS: 'branch-orders',
  CUSTOMER_ORDERS: 'customer-orders',
} as const;

export interface SyncState {
  userId: number | null;
  versions: Record<string, number>;
}
