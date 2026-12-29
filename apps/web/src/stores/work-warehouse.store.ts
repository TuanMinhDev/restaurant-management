import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkWarehouseState {
  warehouseId: number | null;
  setWarehouseId: (warehouseId: number | null) => void;
}

export const useWorkWarehouseStore = create<WorkWarehouseState>()(
  persist((set) => ({ warehouseId: null, setWarehouseId: (warehouseId) => set({ warehouseId }) }), {
    name: 'restaurant-work-warehouse',
    skipHydration: true,
  }),
);
