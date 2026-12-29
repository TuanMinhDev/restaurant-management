'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { KpiReviewPanel } from './kpi-review-panel';
import { KpiTemplatePanel } from './kpi-template-panel';

export function KpiView() {
  const { can } = usePermissions();
  const { requiredBranch } = useWorkBranch();
  return (
    <>
      <PageHeader title="Đánh giá KPI" description="Điểm lấy từ đơn hàng, pha chế, chấm công và phần quản lý chấm" />
      <RouteTabs
        tabs={[
          {
            value: 'reviews',
            label: 'Kết quả tháng',
            content: requiredBranch ? (
              <KpiReviewPanel key={requiredBranch.id} branchId={requiredBranch.id} />
            ) : (
              <EmptyState title="Chưa có chi nhánh" />
            ),
            isHidden: !can(PERMISSIONS.KPI_REVIEW),
          },
          { value: 'templates', label: 'Mẫu theo vị trí', content: <KpiTemplatePanel /> },
        ]}
      />
    </>
  );
}
