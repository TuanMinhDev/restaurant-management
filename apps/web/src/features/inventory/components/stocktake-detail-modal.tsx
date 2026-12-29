import { Modal } from '@mantine/core';
import { PERMISSIONS, type StocktakeDetail } from '@restaurant/shared';
import { QueryState } from '@/components/ui/query-state';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { useStocktake } from '../hooks/use-stock-documents';
import { StocktakeCountForm } from './stocktake-count-form';
import { StocktakeResult } from './stocktake-result';

interface StocktakeDetailModalProps {
  stocktakeId: number;
  onClose: () => void;
}

export function StocktakeDetailModal({ stocktakeId, onClose }: StocktakeDetailModalProps) {
  const query = useStocktake(stocktakeId);
  const { data: user } = useCurrentUser();
  const { can } = usePermissions();
  const canCount = ({ status, assignee }: StocktakeDetail) =>
    status === 'COUNTING' &&
    can(PERMISSIONS.INVENTORY_MANAGE) &&
    (assignee.id === user?.id || can(PERMISSIONS.INVENTORY_APPROVE));
  return (
    <Modal opened onClose={onClose} title={query.data ? `Kiểm kê ${query.data.code}` : 'Kiểm kê'} size="xl">
      <QueryState query={query}>
        {(stocktake) =>
          canCount(stocktake) ? (
            <StocktakeCountForm stocktake={stocktake} onClose={onClose} />
          ) : (
            <StocktakeResult stocktake={stocktake} onClose={onClose} />
          )
        }
      </QueryState>
    </Modal>
  );
}
