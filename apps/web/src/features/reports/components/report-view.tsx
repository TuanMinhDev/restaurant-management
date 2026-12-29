'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { CustomerReportPanel } from './customer-report-panel';
import { FinanceReportPanel } from './finance-report-panel';
import { SalesReportPanel } from './sales-report-panel';
import { WorkforceReportPanel } from './workforce-report-panel';

export function ReportView() {
  const { can } = usePermissions();
  const canView = can(PERMISSIONS.REPORT_VIEW);
  return (
    <>
      <PageHeader title="Báo cáo" />
      <RouteTabs
        tabs={[
          { value: 'sales', label: 'Bán hàng', content: <SalesReportPanel />, isHidden: !canView },
          {
            value: 'finance',
            label: 'Lãi lỗ',
            content: <FinanceReportPanel />,
            isHidden: !can(PERMISSIONS.REPORT_FINANCE),
          },
          { value: 'workforce', label: 'Nhân sự', content: <WorkforceReportPanel />, isHidden: !canView },
          { value: 'customers', label: 'Khách hàng', content: <CustomerReportPanel />, isHidden: !canView },
        ]}
      />
    </>
  );
}
