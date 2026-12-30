'use client';

import { Badge, Container, Text, UnstyledButton } from '@mantine/core';
import { POINT_VALUE, STAMPS_PER_FREE_CUP, TIER_RULES, formatCurrency } from '@restaurant/shared';
import { IconArmchair, IconBell, IconGift, IconHeart, IconLogout, IconReceipt, IconUser } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Mascot } from '@/components/brand/mascot';
import { ROUTES } from '@/config/routes';
import { useCurrentUser, useLogout } from '@/features/auth/hooks/use-auth';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { useMyLoyalty } from '@/features/promotions/hooks/use-promotions';
import { useCurrentPath } from '@/hooks/use-route';
import classes from './account-shell.module.css';

const LINKS = [
  { href: ROUTES.account, label: 'Thông tin cá nhân', icon: IconUser },
  { href: ROUTES.orders, label: 'Đơn của tôi', icon: IconReceipt },
  { href: ROUTES.rewards, label: 'Điểm và ưu đãi', icon: IconGift },
  { href: ROUTES.favorites, label: 'Món yêu thích', icon: IconHeart },
  { href: ROUTES.notifications, label: 'Thông báo', icon: IconBell },
  { href: ROUTES.reservations, label: 'Đặt bàn', icon: IconArmchair },
];

export function AccountShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = useCurrentPath();
  const { data: user } = useCurrentUser();
  const { data: loyalty } = useMyLoyalty();
  const { data: notifications } = useNotifications();
  const logout = useLogout(() => router.replace(ROUTES.login));
  const unreadCount = notifications?.unreadCount ?? 0;
  if (!user) return null;
  return (
    <Container size="xl" className={classes.layout}>
      <aside className={classes.aside}>
        <div className={classes.profile}>
          <span className={classes.avatar}>
            <Mascot size={46} />
          </span>
          <div className={classes.identity}>
            <Text fw={700} fz={18} lh={1.25} truncate>
              {user.fullName}
            </Text>
            <Text size="sm" opacity={0.85}>
              {user.phone}
            </Text>
          </div>
          {loyalty && (
            <div className={classes.stats}>
              <div>
                <Text fw={800} fz={20} lh={1.1}>
                  {loyalty.points}
                </Text>
                <Text size="xs" opacity={0.85}>
                  điểm, trừ được {formatCurrency(loyalty.points * POINT_VALUE)}
                </Text>
              </div>
              <div>
                <Text fw={800} fz={20} lh={1.1}>
                  {loyalty.stamps}/{STAMPS_PER_FREE_CUP}
                </Text>
                <Text size="xs" opacity={0.85}>
                  cốc đã tích
                </Text>
              </div>
              <Badge variant="white" size="lg">
                Hạng {TIER_RULES[loyalty.tier].label}
              </Badge>
            </div>
          )}
        </div>
        <nav className={classes.nav} aria-label="Tài khoản">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={classes.link}
              data-active={pathname.startsWith(href) || undefined}
              aria-current={pathname.startsWith(href) ? 'page' : undefined}
            >
              <Icon size={19} stroke={1.8} />
              <span>{label}</span>
              {href === ROUTES.notifications && unreadCount > 0 && <span className={classes.count}>{unreadCount}</span>}
            </Link>
          ))}
          <UnstyledButton className={classes.link} data-logout onClick={() => logout.mutate()}>
            <IconLogout size={19} stroke={1.8} />
            <span>Đăng xuất</span>
          </UnstyledButton>
        </nav>
      </aside>
      <div className={classes.content}>{children}</div>
    </Container>
  );
}
