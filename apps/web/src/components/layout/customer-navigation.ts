import { IconGift, IconHome, IconMapPin, IconReceipt, IconUser } from '@tabler/icons-react';
import { ROUTES } from '@/config/routes';

export const HEADER_LINKS = [
  { href: ROUTES.home, label: 'Thực đơn' },
  { href: ROUTES.stores, label: 'Cửa hàng' },
  { href: ROUTES.rewards, label: 'Ưu đãi' },
  { href: ROUTES.about, label: 'Về Tiệm Trà' },
  { href: ROUTES.help, label: 'Hỗ trợ' },
];

export const TAB_LINKS = [
  { href: ROUTES.home, label: 'Thực đơn', icon: IconHome },
  { href: ROUTES.stores, label: 'Cửa hàng', icon: IconMapPin },
  { href: ROUTES.rewards, label: 'Ưu đãi', icon: IconGift },
  { href: ROUTES.orders, label: 'Đơn hàng', icon: IconReceipt },
  { href: ROUTES.account, label: 'Tài khoản', icon: IconUser },
];

const TAB_BAR_HIDDEN_PREFIXES = [ROUTES.checkout, '/products/'];

export const isActivePath = (pathname: string, href: string) =>
  href === ROUTES.home ? pathname === href || pathname.startsWith('/products/') : pathname.startsWith(href);

export const hasTabBar = (pathname: string) => !TAB_BAR_HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
