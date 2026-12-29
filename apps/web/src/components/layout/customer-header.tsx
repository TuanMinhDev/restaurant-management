'use client';

import { Button, Container, Group } from '@mantine/core';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { UserMenu } from '@/features/auth/components/user-menu';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { NotificationMenu } from '@/features/notifications/components/notification-menu';
import { BrandLink } from './brand-link';
import classes from './customer-header.module.css';

export function CustomerHeader() {
  const { data: user, isPending } = useCurrentUser();
  return (
    <header className={classes.header}>
      <Container size="lg" h="100%">
        <Group h="100%" justify="space-between" wrap="nowrap">
          <BrandLink href={ROUTES.home} />
          {user && (
            <Group gap="xs" wrap="nowrap">
              <NotificationMenu getOrderUrl={ROUTES.order} />
              <UserMenu user={user} />
            </Group>
          )}
          {!user && !isPending && (
            <Button component={Link} href={ROUTES.login} variant="light">
              Đăng nhập
            </Button>
          )}
        </Group>
      </Container>
    </header>
  );
}
