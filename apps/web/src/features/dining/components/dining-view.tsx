'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { FloorConfigPanel } from './floor-config-panel';
import { FloorPanel } from './floor-panel';
import { ReservationPanel } from './reservation-panel';

export function DiningView() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader title="Bàn" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              { value: 'floor', label: 'Phục vụ', content: <FloorPanel branchId={branchId} /> },
              {
                value: 'reservations',
                label: 'Đặt bàn, chờ bàn',
                content: <ReservationPanel branchId={branchId} />,
              },
              {
                value: 'config',
                label: 'Sơ đồ bàn',
                content: <FloorConfigPanel branchId={branchId} />,
                isHidden: !can(PERMISSIONS.DINING_CONFIG),
              },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
