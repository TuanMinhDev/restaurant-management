'use client';

import { Select } from '@mantine/core';
import { IconBuildingStore } from '@tabler/icons-react';
import { useWorkBranch } from '../hooks/use-branches';

interface WorkBranchSelectProps {
  allowAll?: boolean;
}

export function WorkBranchSelect({ allowAll = false }: WorkBranchSelectProps) {
  const { branches, canViewAll, selectedId, requiredBranch, setBranchId } = useWorkBranch();
  const value = allowAll ? selectedId : (requiredBranch?.id ?? null);
  return (
    <Select
      aria-label="Chi nhánh"
      placeholder={allowAll ? 'Tất cả chi nhánh' : 'Chọn chi nhánh'}
      leftSection={<IconBuildingStore size={16} />}
      data={branches.map(({ id, name }) => ({ value: String(id), label: name }))}
      value={value ? String(value) : null}
      onChange={(next) => setBranchId(next ? Number(next) : null)}
      clearable={allowAll && canViewAll}
      allowDeselect={false}
      w={230}
    />
  );
}
