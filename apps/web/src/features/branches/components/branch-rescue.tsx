import { Button, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { type PublicBranch, formatCurrency } from '@restaurant/shared';
import type { CartLine } from '@/features/cart/lib/cart-items';
import { useCartStore } from '@/stores/cart.store';
import { useBranchChoices } from '../hooks/use-branch-choices';
import { useChangeBranch } from '../hooks/use-change-branch';
import { getBranchStatus } from '../lib/branch-status';
import { BranchPickerModal } from './branch-picker-modal';
import classes from './branch-rescue.module.css';

interface BranchRescueProps {
  branch: PublicBranch;
  lines: CartLine[];
}

export function BranchRescue({ branch, lines }: BranchRescueProps) {
  const [isOpen, { open, close }] = useDisclosure();
  const { choices, isComparing } = useBranchChoices(branch.id);
  const change = useChangeBranch(branch.id, close);
  const missing = lines.filter(({ problem }) => problem !== null);
  const { isActive, label } = getBranchStatus(branch);
  if (isActive && missing.length === 0) return null;

  const suggestion = choices.find(({ isReady, branch: { id } }) => isReady && id !== branch.id);
  const names = [...new Set(missing.map(({ productName }) => productName))].join(', ');
  const removeMissing = () => {
    const { setQuantity } = useCartStore.getState();
    missing.forEach(({ key }) => setQuantity(branch.id, key, 0));
  };

  return (
    <div className={classes.panel} role="status">
      <Text fw={700}>{isActive ? `${branch.name} không đủ món` : `${branch.name} chưa nhận đơn`}</Text>
      <Text size="sm" mt={2}>
        {isActive ? `Cần chọn lại: ${names}.` : `${label}.`}{' '}
        {suggestion
          ? `${suggestion.branch.name} còn đủ món, tạm tính ${formatCurrency(suggestion.subtotal ?? 0)}.`
          : !isComparing && 'Hiện chưa có chi nhánh nào khác còn đủ món trong giỏ.'}
      </Text>
      <div className={classes.actions}>
        {suggestion && (
          <Button loading={change.isPending} onClick={() => change.mutate(suggestion.branch)}>
            Chuyển sang {suggestion.branch.name}
          </Button>
        )}
        {choices.length > 1 && (
          <Button variant="default" onClick={open}>
            Xem chi nhánh khác
          </Button>
        )}
        {missing.length > 0 && (
          <Button variant="subtle" onClick={removeMissing}>
            Bỏ {missing.length} món này khỏi giỏ
          </Button>
        )}
      </div>
      {isOpen && (
        <BranchPickerModal branch={branch} isChanging={change.isPending} onSelect={change.mutate} onClose={close} />
      )}
    </div>
  );
}
