'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { EmployeePanel } from './employee-panel';
import { PositionPanel } from './position-panel';

export function EmployeeView() {
  const canManage = usePermissions().can(PERMISSIONS.EMPLOYEE_MANAGE);
  return (
    <>
      <PageHeader title="Nhân viên" description="Tạo tài khoản và gán chi nhánh ở mục Tài khoản" />
      <RouteTabs
        tabs={[
          { value: 'employees', label: 'Hồ sơ', content: <EmployeePanel canManage={canManage} /> },
          { value: 'positions', label: 'Vị trí', content: <PositionPanel canManage={canManage} /> },
        ]}
      />
    </>
  );
}
