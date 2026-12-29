'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { ManagedTaskPanel } from './managed-task-panel';
import { MyTaskPanel } from './my-task-panel';

export function TaskView() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader title="Công việc" />
      <RouteTabs
        tabs={[
          { value: 'mine', label: 'Việc của tôi', content: <MyTaskPanel /> },
          {
            value: 'managed',
            label: 'Việc đã giao',
            content: <ManagedTaskPanel />,
            isHidden: !can(PERMISSIONS.TASK_MANAGE),
          },
        ]}
      />
    </>
  );
}
