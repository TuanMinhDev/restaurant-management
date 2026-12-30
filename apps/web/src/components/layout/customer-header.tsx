'use client';

import { ActionIcon, Button, Container, Group } from '@mantine/core';
import { IconHeart } from '@tabler/icons-react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { UserMenu } from '@/features/auth/components/user-menu';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { NotificationMenu } from '@/features/notifications/components/notification-menu';
import { useCurrentPath } from '@/hooks/use-route';
import { BrandLink } from './brand-link';
import classes from './customer-header.module.css';
import { HEADER_LINKS, isActivePath } from './customer-navigation';

export function CustomerHeader() {
  const { data: user, isPending } = useCurrentUser();
  const pathname = useCurrentPath();
  return (
    <header className={classes.header}>
      <Container size="xl" h="100%">
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap={32} wrap="nowrap">
            <BrandLink href={ROUTES.home} />
            <nav className={classes.nav} aria-label="Trang của khách">
              {HEADER_LINKS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={classes.link}
                  data-active={isActivePath(pathname, href) || undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </Group>
          {user && (
            <Group gap={4} wrap="nowrap">
              <ActionIcon
                component={Link}
                href={ROUTES.favorites}
                variant="subtle"
                color="dark"
                size="lg"
                aria-label="Món yêu thích"
              >
                <IconHeart size={20} />
              </ActionIcon>
              <NotificationMenu getOrderUrl={ROUTES.order} allUrl={ROUTES.notifications} />
              <UserMenu user={user} />
            </Group>
          )}
          {!user && !isPending && (
            <Group gap="xs" wrap="nowrap">
              <Button component={Link} href={ROUTES.register} variant="subtle" radius="xl" visibleFrom="sm">
                Đăng ký
              </Button>
              <Button component={Link} href={ROUTES.login} radius="xl">
                Đăng nhập
              </Button>
            </Group>
          )}
        </Group>
      </Container>
    </header>
  );
}
