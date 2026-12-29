import { ALL_PERMISSIONS, PERMISSIONS as P, type PermissionCode } from './permissions';

export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  STAFF: 'STAFF',
  KITCHEN: 'KITCHEN',
  STOREKEEPER: 'STOREKEEPER',
  CUSTOMER: 'CUSTOMER',
} as const;

export type SystemRole = (typeof ROLES)[keyof typeof ROLES];

const CHAIN_ONLY_PERMISSIONS: PermissionCode[] = [
  P.ROLE_MANAGE,
  P.BRANCH_MANAGE,
  P.MENU_MANAGE,
  P.INVENTORY_CATALOG,
  P.RECIPE_MANAGE,
  P.KPI_TEMPLATE,
  P.PAYROLL_APPROVE,
  P.PROMOTION_MANAGE,
];

export const DEFAULT_ROLES: { code: SystemRole; name: string; description: string; permissions: PermissionCode[] }[] = [
  { code: ROLES.ADMIN, name: 'Admin', description: 'Quản trị toàn hệ thống', permissions: ALL_PERMISSIONS },
  {
    code: ROLES.MANAGER,
    name: 'Quản lý',
    description: 'Quản lý chi nhánh được giao',
    permissions: ALL_PERMISSIONS.filter((code) => !CHAIN_ONLY_PERMISSIONS.includes(code)),
  },
  {
    code: ROLES.STAFF,
    name: 'Nhân viên',
    description: 'Tiếp nhận, phục vụ và thu tiền',
    permissions: [
      P.ORDER_VIEW,
      P.ORDER_CREATE,
      P.ORDER_UPDATE,
      P.ORDER_CANCEL,
      P.PAYMENT_CONFIRM,
      P.MENU_VIEW,
      P.MENU_AVAILABILITY,
      P.BRANCH_VIEW,
      P.INCIDENT_MANAGE,
    ],
  },
  {
    code: ROLES.KITCHEN,
    name: 'Pha chế',
    description: 'Nhận đơn và pha chế',
    permissions: [P.KITCHEN_VIEW, P.KITCHEN_UPDATE, P.MENU_AVAILABILITY],
  },
  {
    code: ROLES.STOREKEEPER,
    name: 'Nhân viên kho',
    description: 'Lập phiếu kho, kiểm kê và đặt hàng',
    permissions: [P.INVENTORY_VIEW, P.INVENTORY_MANAGE, P.PURCHASE_MANAGE, P.BRANCH_VIEW],
  },
  { code: ROLES.CUSTOMER, name: 'Khách hàng', description: 'Đặt món và theo dõi đơn', permissions: [] },
];
