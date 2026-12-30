import { Badge, Text, UnstyledButton } from '@mantine/core';
import { formatCurrency } from '@restaurant/shared';
import { IconAlertCircle, IconBuildingStore, IconCircleCheck } from '@tabler/icons-react';
import type { BranchChoice } from '../lib/branch-choices';
import { getBranchStatus } from '../lib/branch-status';
import classes from './branch-picker.module.css';

interface BranchChoiceCardProps {
  choice: BranchChoice;
  isSelected: boolean;
  isDisabled: boolean;
  onSelect: () => void;
}

function Availability({ choice: { missingNames, isReady } }: { choice: BranchChoice }) {
  if (missingNames.length > 0) {
    return (
      <span className={classes.stock} data-missing>
        <IconAlertCircle size={16} />
        Hết {missingNames.join(', ')}
      </span>
    );
  }
  return isReady ? (
    <span className={classes.stock}>
      <IconCircleCheck size={16} />
      Còn đủ món trong giỏ
    </span>
  ) : null;
}

export function BranchChoiceCard({ choice, isSelected, isDisabled, onSelect }: BranchChoiceCardProps) {
  const { branch, subtotal, isActive } = choice;
  return (
    <UnstyledButton
      className={classes.choice}
      disabled={isDisabled}
      aria-pressed={isSelected}
      data-selected={isSelected || undefined}
      data-inactive={!isActive || undefined}
      onClick={onSelect}
    >
      <span className={classes.icon}>
        <IconBuildingStore size={22} stroke={1.7} />
      </span>
      <span className={classes.body}>
        <span className={classes.heading}>
          <Text component="span" fw={700} lh={1.35}>
            {branch.name}
          </Text>
          {isSelected && <Badge>Đang chọn</Badge>}
          {!isActive && <Badge color="gray">{getBranchStatus(branch).label}</Badge>}
        </span>
        <Text component="span" size="sm" c="gray.7" display="block">
          {branch.address}
        </Text>
        <span className={classes.meta}>
          <Availability choice={choice} />
          {isActive && (
            <Text component="span" size="sm" c="gray.7">
              Mở đến {branch.closeTime}
            </Text>
          )}
        </span>
      </span>
      {choice.isReady && subtotal !== null && (
        <Text component="span" fw={700} className={classes.price}>
          {formatCurrency(subtotal)}
        </Text>
      )}
    </UnstyledButton>
  );
}
