import { Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { PublicBranch } from '@restaurant/shared';
import { IconBuildingStore } from '@tabler/icons-react';
import { useChangeBranch } from '../hooks/use-change-branch';
import { getBranchStatus } from '../lib/branch-status';
import { BranchPickerModal } from './branch-picker-modal';
import classes from './selected-branch.module.css';

interface SelectedBranchProps {
  branch: PublicBranch;
  canBrowseClosed?: boolean;
  isDisabled?: boolean;
}

export function SelectedBranch({ branch, canBrowseClosed, isDisabled }: SelectedBranchProps) {
  const [isOpen, { open, close }] = useDisclosure();
  const change = useChangeBranch(branch.id, close);
  const status = getBranchStatus(branch);
  return (
    <>
      <UnstyledButton
        className={classes.card}
        disabled={isDisabled}
        aria-label={`Đổi chi nhánh, đang chọn ${branch.name}`}
        onClick={open}
      >
        <span className={classes.icon}>
          <IconBuildingStore size={24} stroke={1.7} />
        </span>
        <span className={classes.body}>
          <Text component="span" fw={700} fz={17} lh={1.3} display="block">
            {branch.name}
          </Text>
          <Text component="span" size="sm" c="gray.7" display="block">
            {branch.address}
          </Text>
          <span className={classes.status} data-inactive={!status.isActive || undefined}>
            {status.isActive ? `Đang mở đến ${branch.closeTime}` : status.label}
          </span>
        </span>
        <span className={classes.action}>Đổi</span>
      </UnstyledButton>
      {isOpen && (
        <BranchPickerModal
          branch={branch}
          canBrowseClosed={canBrowseClosed}
          isChanging={change.isPending}
          onSelect={change.mutate}
          onClose={close}
        />
      )}
    </>
  );
}
