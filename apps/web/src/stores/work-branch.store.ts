import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkBranchState {
  branchId: number | null;
  setBranchId: (branchId: number | null) => void;
}

export const useWorkBranchStore = create<WorkBranchState>()(
  persist((set) => ({ branchId: null, setBranchId: (branchId) => set({ branchId }) }), {
    name: 'restaurant-work-branch',
    skipHydration: true,
  }),
);
