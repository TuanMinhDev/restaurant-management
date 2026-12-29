import { Paper, Text } from '@mantine/core';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { FilterBar } from '@/components/ui/filter-bar';
import { BranchOptionList } from './branch-option-list';

export function BranchOptionPanel() {
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
        <Text size="sm" c="dimmed">
          Tắt một lựa chọn thì khách không chọn được ở mọi món của chi nhánh này.
        </Text>
      </FilterBar>
      <Paper p="md" maw={640}>
        <BranchScope>{(branchId) => <BranchOptionList branchId={branchId} />}</BranchScope>
      </Paper>
    </>
  );
}
