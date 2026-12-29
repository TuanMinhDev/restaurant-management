import { type CurrentUser, PERMISSIONS, type PermissionCode } from '@restaurant/shared';
import {
  IconAlertTriangle,
  IconArmchair,
  IconArrowsExchange,
  IconBottle,
  IconBook2,
  IconBuildingWarehouse,
  IconBulb,
  IconBuildingStore,
  IconCalendarWeek,
  IconCashRegister,
  IconCash,
  IconChartBar,
  IconChecklist,
  IconCup,
  IconClipboardList,
  IconClockCheck,
  IconCoin,
  IconDiscount,
  IconHeartHandshake,
  IconHistory,
  IconIdBadge2,
  IconListCheck,
  IconMessageStar,
  IconReportAnalytics,
  IconSpeakerphone,
  IconReceipt,
  IconShoppingCart,
  IconTransfer,
  IconShieldLock,
  IconTargetArrow,
  IconTool,
  IconUserCheck,
  IconUsers,
  IconWallet,
} from '@tabler/icons-react';
import { ROUTES } from './routes';

export interface NavigationItem {
  label: string;
  href: string;
  icon: typeof IconUsers;
  permissions: PermissionCode[];
  isForBranchMembers?: boolean;
}

export interface NavigationSection {
  label: string;
  items: NavigationItem[];
}

const NAVIGATION_SECTIONS: NavigationSection[] = [
  {
    label: 'Bán hàng',
    items: [
      { label: 'Tổng quan', href: ROUTES.dashboard, icon: IconChartBar, permissions: [PERMISSIONS.DASHBOARD_VIEW] },
      { label: 'Bán tại quầy', href: ROUTES.counter, icon: IconCashRegister, permissions: [PERMISSIONS.ORDER_CREATE] },
      { label: 'Pha chế', href: ROUTES.kitchen, icon: IconCup, permissions: [PERMISSIONS.KITCHEN_VIEW] },
      { label: 'Đơn hàng', href: ROUTES.dashboardOrders, icon: IconReceipt, permissions: [PERMISSIONS.ORDER_VIEW] },
      { label: 'Bàn', href: ROUTES.tables, icon: IconArmchair, permissions: [PERMISSIONS.ORDER_CREATE] },
      {
        label: 'Thu ngân',
        href: ROUTES.cashier,
        icon: IconCash,
        permissions: [PERMISSIONS.PAYMENT_CONFIRM, PERMISSIONS.CASH_MANAGE],
      },
      { label: 'Thực đơn', href: ROUTES.menu, icon: IconBottle, permissions: [PERMISSIONS.MENU_VIEW] },
    ],
  },
  {
    label: 'Khách hàng',
    items: [
      {
        label: 'Khách hàng',
        href: ROUTES.customers,
        icon: IconHeartHandshake,
        permissions: [PERMISSIONS.CUSTOMER_VIEW],
      },
      { label: 'Khuyến mãi', href: ROUTES.promotions, icon: IconDiscount, permissions: [PERMISSIONS.PROMOTION_MANAGE] },
      { label: 'Phản hồi', href: ROUTES.feedback, icon: IconMessageStar, permissions: [PERMISSIONS.FEEDBACK_MANAGE] },
    ],
  },
  {
    label: 'Nhân sự và ca làm',
    items: [
      { label: 'Việc của tôi', href: ROUTES.myWork, icon: IconUserCheck, permissions: [], isForBranchMembers: true },
      {
        label: 'Bàn giao ca',
        href: ROUTES.handovers,
        icon: IconArrowsExchange,
        permissions: [PERMISSIONS.HANDOVER_VIEW],
        isForBranchMembers: true,
      },
      {
        label: 'Checklist',
        href: ROUTES.checklists,
        icon: IconListCheck,
        permissions: [PERMISSIONS.CHECKLIST_MANAGE],
        isForBranchMembers: true,
      },
      {
        label: 'Thông báo nội bộ',
        href: ROUTES.announcements,
        icon: IconSpeakerphone,
        permissions: [PERMISSIONS.ANNOUNCEMENT_MANAGE],
        isForBranchMembers: true,
      },
      { label: 'Xếp lịch', href: ROUTES.schedule, icon: IconCalendarWeek, permissions: [PERMISSIONS.SCHEDULE_MANAGE] },
      {
        label: 'Duyệt yêu cầu',
        href: ROUTES.requests,
        icon: IconChecklist,
        permissions: [PERMISSIONS.SCHEDULE_MANAGE, PERMISSIONS.LEAVE_REVIEW, PERMISSIONS.ATTENDANCE_MANAGE],
      },
      {
        label: 'Chấm công',
        href: ROUTES.attendance,
        icon: IconClockCheck,
        permissions: [PERMISSIONS.ATTENDANCE_VIEW, PERMISSIONS.ATTENDANCE_MANAGE],
      },
      { label: 'Nhân viên', href: ROUTES.employees, icon: IconIdBadge2, permissions: [PERMISSIONS.EMPLOYEE_VIEW] },
      {
        label: 'Đánh giá KPI',
        href: ROUTES.kpi,
        icon: IconTargetArrow,
        permissions: [PERMISSIONS.KPI_REVIEW, PERMISSIONS.KPI_TEMPLATE],
      },
      {
        label: 'Tiền lương',
        href: ROUTES.payroll,
        icon: IconWallet,
        permissions: [PERMISSIONS.PAYROLL_MANAGE, PERMISSIONS.PAYROLL_APPROVE],
      },
    ],
  },
  {
    label: 'Kho và mua hàng',
    items: [
      {
        label: 'Kho',
        href: ROUTES.inventory,
        icon: IconBuildingWarehouse,
        permissions: [PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.INVENTORY_CATALOG],
      },
      {
        label: 'Phiếu kho',
        href: ROUTES.inventoryDocuments,
        icon: IconTransfer,
        permissions: [PERMISSIONS.INVENTORY_VIEW],
      },
      {
        label: 'Mua hàng',
        href: ROUTES.purchasing,
        icon: IconShoppingCart,
        permissions: [PERMISSIONS.PURCHASE_MANAGE, PERMISSIONS.PURCHASE_APPROVE, PERMISSIONS.PAYABLE_MANAGE],
      },
      {
        label: 'Công thức',
        href: ROUTES.recipes,
        icon: IconBook2,
        permissions: [PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.RECIPE_MANAGE],
      },
    ],
  },
  {
    label: 'Vận hành',
    items: [
      {
        label: 'Công việc',
        href: ROUTES.tasks,
        icon: IconClipboardList,
        permissions: [PERMISSIONS.TASK_MANAGE],
        isForBranchMembers: true,
      },
      {
        label: 'Sự cố',
        href: ROUTES.incidents,
        icon: IconAlertTriangle,
        permissions: [PERMISSIONS.INCIDENT_MANAGE],
        isForBranchMembers: true,
      },
      { label: 'Thiết bị', href: ROUTES.assets, icon: IconTool, permissions: [PERMISSIONS.ASSET_MANAGE] },
      {
        label: 'Chi phí',
        href: ROUTES.expenses,
        icon: IconCoin,
        permissions: [PERMISSIONS.EXPENSE_MANAGE, PERMISSIONS.EXPENSE_APPROVE],
      },
    ],
  },
  {
    label: 'Báo cáo',
    items: [
      {
        label: 'Báo cáo',
        href: ROUTES.reports,
        icon: IconReportAnalytics,
        permissions: [PERMISSIONS.REPORT_VIEW, PERMISSIONS.REPORT_FINANCE],
      },
      { label: 'Gợi ý vận hành', href: ROUTES.insights, icon: IconBulb, permissions: [PERMISSIONS.INSIGHT_VIEW] },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { label: 'Chi nhánh', href: ROUTES.branches, icon: IconBuildingStore, permissions: [PERMISSIONS.BRANCH_VIEW] },
      { label: 'Tài khoản', href: ROUTES.users, icon: IconUsers, permissions: [PERMISSIONS.USER_VIEW] },
      { label: 'Vai trò và quyền', href: ROUTES.roles, icon: IconShieldLock, permissions: [PERMISSIONS.ROLE_MANAGE] },
      { label: 'Nhật ký', href: ROUTES.auditLogs, icon: IconHistory, permissions: [PERMISSIONS.AUDIT_VIEW] },
    ],
  },
];

const isVisible = (user: CurrentUser, { permissions, isForBranchMembers }: NavigationItem) =>
  (isForBranchMembers && user.branches.length > 0) ||
  permissions.some((permission) => user.permissions.includes(permission));

export const getNavigation = (user: CurrentUser) =>
  NAVIGATION_SECTIONS.map(({ label, items }) => ({
    label,
    items: items.filter((item) => isVisible(user, item)),
  })).filter(({ items }) => items.length > 0);

const NAVIGATION_ITEMS = NAVIGATION_SECTIONS.flatMap(({ items }) => items);

export function canOpenPage(user: CurrentUser, pathname: string) {
  const item = NAVIGATION_ITEMS.find(({ href }) => href === pathname);
  return !item || pathname === ROUTES.dashboard || isVisible(user, item);
}
