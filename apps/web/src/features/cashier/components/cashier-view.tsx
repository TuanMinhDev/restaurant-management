'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { CurrentSessionPanel } from './current-session-panel';
import { SessionHistoryPanel } from './session-history-panel';
import { TransferReconcilePanel } from './transfer-reconcile-panel';

export function CashierView() {
  const { can } = usePermissions();
  const canCollect = can(PERMISSIONS.PAYMENT_CONFIRM);
  return (
    <>
      <PageHeader title="Thu ngân" actions={<WorkBranchSelect />} />
      <BranchScope>
        {(branchId) => (
          <RouteTabs
            tabs={[
              {
                value: 'session',
                label: 'Ca của tôi',
                content: <CurrentSessionPanel branchId={branchId} />,
                isHidden: !canCollect,
              },
              { value: 'history', label: 'Lịch sử ca', content: <SessionHistoryPanel branchId={branchId} /> },
              {
                value: 'transfers',
                label: 'Đối soát chuyển khoản',
                content: <TransferReconcilePanel branchId={branchId} />,
                isHidden: !can(PERMISSIONS.CASH_MANAGE),
              },
            ]}
          />
        )}
      </BranchScope>
    </>
  );
}
