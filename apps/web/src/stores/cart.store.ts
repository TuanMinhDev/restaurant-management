import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type CartItem, addCartItem, updateCartItem } from '@/features/cart/lib/cart-items';

export type Fulfilment = 'DELIVERY' | 'PICKUP';

interface CartState {
  isHydrated: boolean;
  branchId: number | null;
  fulfilment: Fulfilment;
  itemsByBranch: Record<number, CartItem[]>;
  selectBranch: (branchId: number) => void;
  moveToBranch: (fromId: number, toId: number) => void;
  setFulfilment: (fulfilment: Fulfilment) => void;
  addItem: (branchId: number, item: Omit<CartItem, 'key'>) => void;
  setQuantity: (branchId: number, key: string, quantity: number) => void;
  clear: (branchId: number) => void;
}

const EMPTY: CartItem[] = [];

export const useCartStore = create<CartState>()(
  persist(
    (set) => {
      const updateItems = (branchId: number, update: (items: CartItem[]) => CartItem[]) =>
        set(({ itemsByBranch }) => ({
          itemsByBranch: { ...itemsByBranch, [branchId]: update(itemsByBranch[branchId] ?? EMPTY) },
        }));
      return {
        isHydrated: false,
        branchId: null,
        fulfilment: 'DELIVERY',
        itemsByBranch: {},
        selectBranch: (branchId) => set({ branchId }),
        moveToBranch: (fromId, toId) =>
          set(({ itemsByBranch }) => ({
            branchId: toId,
            itemsByBranch: {
              ...itemsByBranch,
              [toId]: itemsByBranch[fromId] ?? EMPTY,
              [fromId]: itemsByBranch[toId] ?? EMPTY,
            },
          })),
        setFulfilment: (fulfilment) => set({ fulfilment }),
        addItem: (branchId, item) => updateItems(branchId, (items) => addCartItem(items, item)),
        setQuantity: (branchId, key, quantity) =>
          updateItems(branchId, (items) => updateCartItem(items, key, quantity)),
        clear: (branchId) => updateItems(branchId, () => EMPTY),
      };
    },
    {
      name: 'restaurant-cart',
      version: 1,
      skipHydration: true,
      partialize: ({ branchId, fulfilment, itemsByBranch }) => ({ branchId, fulfilment, itemsByBranch }),
      onRehydrateStorage: () => () => useCartStore.setState({ isHydrated: true }),
    },
  ),
);

export const selectBranchItems = (branchId: number | null) => (state: CartState) =>
  (branchId === null ? undefined : state.itemsByBranch[branchId]) ?? EMPTY;
