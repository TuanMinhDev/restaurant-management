'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { getNavigation } from '@/config/navigation';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { OverviewView } from '@/features/reports/components/overview-view';

export function DashboardHome() {
  const router = useRouter();
  const { can } = usePermissions();
  const { data: user } = useCurrentUser();
  const canViewOverview = can(PERMISSIONS.DASHBOARD_VIEW);
  const firstPage = user && getNavigation(user)[0]?.items[0]?.href;

  useEffect(() => {
    if (!canViewOverview && firstPage) router.replace(firstPage);
  }, [canViewOverview, firstPage, router]);

  return canViewOverview ? <OverviewView /> : null;
}
