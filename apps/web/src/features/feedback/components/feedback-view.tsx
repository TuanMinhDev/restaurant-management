'use client';

import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { ComplaintPanel } from './complaint-panel';
import { ReviewPanel } from './review-panel';

export function FeedbackView() {
  const { selectedId } = useWorkBranch();
  const branchId = selectedId ?? undefined;
  return (
    <>
      <PageHeader title="Phản hồi của khách" actions={<WorkBranchSelect allowAll />} />
      <RouteTabs
        tabs={[
          { value: 'reviews', label: 'Đánh giá', content: <ReviewPanel key={branchId} branchId={branchId} /> },
          { value: 'complaints', label: 'Khiếu nại', content: <ComplaintPanel key={branchId} branchId={branchId} /> },
        ]}
      />
    </>
  );
}
