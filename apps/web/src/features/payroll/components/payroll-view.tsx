'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { AdjustmentPanel } from './adjustment-panel';
import { PayrollPanel } from './payroll-panel';
import { SalaryPanel } from './salary-panel';

export function PayrollView() {
  const canManage = usePermissions().can(PERMISSIONS.PAYROLL_MANAGE);
  const { requiredBranch } = useWorkBranch();
  if (!requiredBranch) return <EmptyState title="Chưa có chi nhánh" />;
  const { id } = requiredBranch;
  return (
    <>
      <PageHeader title="Tiền lương" description="Tính từ bảng công đã chốt, giờ làm thêm và KPI đã chốt" />
      <RouteTabs
        tabs={[
          { value: 'periods', label: 'Bảng lương', content: <PayrollPanel key={id} branchId={id} /> },
          {
            value: 'adjustments',
            label: 'Khoản cộng trừ',
            content: <AdjustmentPanel key={id} branchId={id} />,
            isHidden: !canManage,
          },
          {
            value: 'salaries',
            label: 'Mức lương',
            content: <SalaryPanel key={id} branchId={id} />,
            isHidden: !canManage,
          },
        ]}
      />
    </>
  );
}
