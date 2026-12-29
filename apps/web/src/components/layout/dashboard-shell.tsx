'use client';

import { AppShell, Box, Burger, Group, ScrollArea } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useCurrentPath } from '@/hooks/use-route';
import type { ReactNode } from 'react';
import { canOpenPage, getNavigation } from '@/config/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { ROUTES } from '@/config/routes';
import { UserMenu } from '@/features/auth/components/user-menu';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { NotificationMenu } from '@/features/notifications/components/notification-menu';
import { BrandLink } from './brand-link';
import classes from './dashboard-shell.module.css';
import { NavigationGroup } from './navigation-group';

const HEADER_HEIGHT = 60;
const NAVBAR_WIDTH = 240;

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = useCurrentPath();
  const { data: user } = useCurrentUser();
  const { can } = usePermissions();
  const [isOpen, { toggle, close }] = useDisclosure();
  return (
    <AppShell
      layout="alt"
      header={{ height: HEADER_HEIGHT }}
      navbar={{ width: NAVBAR_WIDTH, breakpoint: 'md', collapsed: { mobile: !isOpen } }}
      padding={{ base: 'md', md: 'xl' }}
    >
      <AppShell.Header className={classes.header}>
        <Group h="100%" px={{ base: 'md', md: 'xl' }} justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={isOpen} onClick={toggle} hiddenFrom="md" size="sm" aria-label="Mở menu" />
            <Box hiddenFrom="md">
              <BrandLink href={ROUTES.dashboard} isCompact />
            </Box>
          </Group>
          {user && (
            <Group gap="xs" wrap="nowrap">
              <NotificationMenu getOrderUrl={can('order.view') ? ROUTES.dashboardOrder : () => ROUTES.kitchen} />
              <UserMenu user={user} />
            </Group>
          )}
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="sm" className={classes.navbar}>
        <Group justify="space-between" px="xs" pt={4} pb="lg">
          <BrandLink href={ROUTES.dashboard} c="white" />
          <Burger opened onClick={close} hiddenFrom="md" size="sm" color="white" aria-label="Đóng menu" />
        </Group>
        <AppShell.Section grow component={ScrollArea} type="scroll">
          {user &&
            getNavigation(user).map((section) => (
              <NavigationGroup key={section.label} {...section} pathname={pathname} onNavigate={close} />
            ))}
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        {user && !canOpenPage(user, pathname) ? (
          <EmptyState
            title="Bạn không có quyền xem trang này"
            description="Hãy liên hệ quản lý nếu bạn cần được cấp quyền."
          />
        ) : (
          children
        )}
      </AppShell.Main>
    </AppShell>
  );
}
