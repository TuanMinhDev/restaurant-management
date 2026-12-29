'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { ChecklistTemplatePanel } from './checklist-template-panel';
import { DailyChecklistPanel } from './daily-checklist-panel';

export function ChecklistView() {
  const canManage = usePermissions().can(PERMISSIONS.CHECKLIST_MANAGE);
  return (
    <>
      <PageHeader title="Checklist" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              { value: 'daily', label: 'Hôm nay', content: <DailyChecklistPanel branchId={branchId} /> },
              {
                value: 'templates',
                label: 'Danh sách việc',
                content: <ChecklistTemplatePanel branchId={branchId} />,
                isHidden: !canManage,
              },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
