import { Chip, Loader, Text } from '@mantine/core';
import type { PublicBranch } from '@restaurant/shared';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { useBranchChoices } from '../hooks/use-branch-choices';
import { searchBranchChoices } from '../lib/branch-choices';
import { BranchChoiceCard } from './branch-choice-card';
import classes from './branch-picker.module.css';

interface BranchPickerModalProps {
  branch: PublicBranch;
  canBrowseClosed?: boolean;
  isChanging: boolean;
  onSelect: (branch: PublicBranch) => void;
  onClose: () => void;
}

export function BranchPickerModal({
  branch,
  canBrowseClosed = false,
  isChanging,
  onSelect,
  onClose,
}: BranchPickerModalProps) {
  const { choices, itemCount, isComparing } = useBranchChoices(branch.id);
  const [search, setSearch] = useState('');
  const [isReadyOnly, setIsReadyOnly] = useState(false);
  const readyCount = choices.filter(({ isReady }) => isReady).length;
  const visible = searchBranchChoices(choices, search).filter(({ isReady }) => !isReadyOnly || isReady);

  return (
    <SheetModal title="Chọn chi nhánh" size={640} onClose={onClose}>
      <div className={classes.toolbar}>
        <SearchInput size="md" placeholder="Tìm theo tên, đường, quận" onSearch={setSearch} />
        {isComparing && (
          <Text size="sm" c="gray.7">
            <Loader size={14} mr={8} />
            Đang xem chi nhánh nào còn món
          </Text>
        )}
        {itemCount > 0 && !isComparing && (
          <Chip checked={isReadyOnly} onChange={setIsReadyOnly}>
            Còn đủ món trong giỏ ({readyCount})
          </Chip>
        )}
      </div>
      <div className={classes.list}>
        {visible.map((choice) => (
          <BranchChoiceCard
            key={choice.branch.id}
            choice={choice}
            isSelected={choice.branch.id === branch.id}
            isDisabled={isChanging || (!canBrowseClosed && !choice.isActive)}
            onSelect={() => (choice.branch.id === branch.id ? onClose() : onSelect(choice.branch))}
          />
        ))}
      </div>
      {visible.length === 0 && (
        <EmptyState title="Không có chi nhánh phù hợp" description="Thử tìm tên khác hoặc bỏ bớt bộ lọc." />
      )}
    </SheetModal>
  );
}
