'use client';

import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { AnomalyPanel } from './anomaly-panel';
import { ForecastPanel } from './forecast-panel';
import { MenuInsightPanel } from './menu-insight-panel';
import { StaffingPanel } from './staffing-panel';

export function InsightView() {
  return (
    <>
      <PageHeader title="Gợi ý vận hành" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              { value: 'alerts', label: 'Bất thường', content: <AnomalyPanel branchId={branchId} /> },
              { value: 'forecast', label: 'Dự báo nhập hàng', content: <ForecastPanel branchId={branchId} /> },
              { value: 'menu', label: 'Phân tích thực đơn', content: <MenuInsightPanel branchId={branchId} /> },
              { value: 'staffing', label: 'Gợi ý xếp ca', content: <StaffingPanel branchId={branchId} /> },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
