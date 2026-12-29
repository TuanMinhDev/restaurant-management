'use client';

import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { SchedulePanel } from './schedule-panel';
import { TemplatePanel } from './template-panel';

export function ScheduleView() {
  return (
    <>
      <PageHeader title="Xếp lịch" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              { value: 'week', label: 'Lịch tuần', content: <SchedulePanel branchId={branchId} /> },
              { value: 'templates', label: 'Mẫu ca', content: <TemplatePanel branchId={branchId} /> },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
