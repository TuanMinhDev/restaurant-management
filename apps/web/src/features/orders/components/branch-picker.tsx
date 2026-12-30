import { Badge, Radio, Stack, Text } from '@mantine/core';
import type { PublicBranch } from '@restaurant/shared';
import { usePublicBranches } from '@/features/branches/hooks/use-branches';
import classes from './branch-picker.module.css';

interface BranchPickerProps {
  value: PublicBranch;
  isPickup: boolean;
  isChanging: boolean;
  onChange: (branch: PublicBranch) => void;
}

function getClosedReason({ isOpen, isAcceptingOrders, openTime }: PublicBranch) {
  if (!isOpen) return `Mở cửa lúc ${openTime}`;
  return isAcceptingOrders ? null : 'Tạm ngừng nhận đơn';
}

export function BranchPicker({ value, isPickup, isChanging, onChange }: BranchPickerProps) {
  const { data: branches = [value] } = usePublicBranches();
  return (
    <Radio.Group
      label={isPickup ? 'Chi nhánh đến lấy' : 'Chi nhánh giao nước'}
      value={String(value.id)}
      onChange={(id) => {
        const next = branches.find((branch) => String(branch.id) === id);
        if (next && next.id !== value.id) onChange(next);
      }}
    >
      <Stack gap="xs" mt={6}>
        {branches.map((branch) => {
          const closedReason = getClosedReason(branch);
          return (
            <Radio.Card
              key={branch.id}
              value={String(branch.id)}
              className={classes.card}
              disabled={isChanging || closedReason !== null}
            >
              <Radio.Indicator />
              <span className={classes.body}>
                <Text component="span" fw={700} display="block">
                  {branch.name}
                </Text>
                <Text component="span" size="sm" c="dimmed" display="block">
                  {isPickup ? branch.address : `Giao tới ${branch.deliveryArea ?? 'khu vực gần chi nhánh'}`}
                </Text>
                {isPickup && (
                  <Text component="span" size="xs" c="dimmed" display="block">
                    Mở cửa {branch.openTime} đến {branch.closeTime}
                  </Text>
                )}
              </span>
              {closedReason && <Badge color="gray">{closedReason}</Badge>}
            </Radio.Card>
          );
        })}
      </Stack>
    </Radio.Group>
  );
}
