import { useEffect } from 'react';
import { useCartStore } from '@/stores/cart.store';
import { useWorkBranchStore } from '@/stores/work-branch.store';
import { useWorkWarehouseStore } from '@/stores/work-warehouse.store';

export function StoreHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    void useWorkBranchStore.persist.rehydrate();
    void useWorkWarehouseStore.persist.rehydrate();
  }, []);
  return null;
}
