import { Button } from '@mantine/core';
import { useState } from 'react';
import { ReasonModal } from '@/components/ui/reason-modal';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryMutation } from '../hooks/use-inventory-mutation';

interface StocktakeCancelButtonProps {
  stocktakeId: number;
  onDone: () => void;
}

export function StocktakeCancelButton({ stocktakeId, onDone }: StocktakeCancelButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const cancel = useInventoryMutation({
    mutationFn: (reason: string) => stockDocumentApi.cancelStocktake(stocktakeId, reason),
    successMessage: 'Đã hủy đợt kiểm kê',
    onSuccess: onDone,
  });
  return (
    <>
      <Button variant="subtle" color="red" onClick={() => setIsOpen(true)}>
        Hủy đợt
      </Button>
      {isOpen && (
        <ReasonModal
          title="Hủy đợt kiểm kê"
          submitLabel="Hủy đợt"
          isSubmitting={cancel.isPending}
          onSubmit={(reason) => cancel.mutate(reason)}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
