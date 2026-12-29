'use client';

import { Center, Loader } from '@mantine/core';
import type { CurrentUser, PermissionCode } from '@restaurant/shared';
import { useRouter } from 'next/navigation';
import { useCurrentPath } from '@/hooks/use-route';
import { type ReactNode, useEffect } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useCurrentUser } from '../hooks/use-auth';
import { getLoginUrl, isStaff } from '../lib';

interface AuthGuardProps {
  permissions?: PermissionCode[];
  requireStaff?: boolean;
  children: ReactNode;
}

const isAllowed = (user: CurrentUser, { permissions, requireStaff }: Omit<AuthGuardProps, 'children'>) =>
  (!requireStaff || isStaff(user)) &&
  (!permissions || permissions.some((permission) => user.permissions.includes(permission)));

export function AuthGuard({ children, ...rules }: AuthGuardProps) {
  const query = useCurrentUser();
  const router = useRouter();
  const pathname = useCurrentPath();
  const isSignedOut = query.data === null;

  useEffect(() => {
    if (isSignedOut) router.replace(getLoginUrl(pathname));
  }, [isSignedOut, pathname, router]);

  return (
    <QueryState query={query}>
      {(user) => {
        if (!user) {
          return (
            <Center py={64}>
              <Loader aria-label="Đang chuyển tới trang đăng nhập" />
            </Center>
          );
        }
        if (!isAllowed(user, rules)) {
          return (
            <EmptyState
              title="Bạn không có quyền xem trang này"
              description="Hãy liên hệ quản lý nếu bạn cần được cấp quyền."
            />
          );
        }
        return children;
      }}
    </QueryState>
  );
}
