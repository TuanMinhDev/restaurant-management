import type { OrderDetail } from '@restaurant/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { toReorderItems } from '@/features/cart/lib/cart-items';
import { menuApi } from '@/features/menu/api/menu.api';
import { menuKeys } from '@/features/menu/api/menu.keys';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { notifySuccess } from '@/lib/notify';
import { useCartStore } from '@/stores/cart.store';

export function useReorder({ branch, items }: OrderDetail) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useApiMutation({
    mutationFn: async () => {
      const menu = await queryClient.fetchQuery({
        queryKey: menuKeys.branchMenu(branch.id),
        queryFn: () => menuApi.getBranchMenu(branch.id),
      });
      return toReorderItems(items, menu);
    },
    onSuccess: (cartItems) => {
      const { selectBranch, addItem } = useCartStore.getState();
      selectBranch(branch.id);
      cartItems.forEach((item) => addItem(branch.id, item));
      const skipped = items.length - cartItems.length;
      notifySuccess(skipped ? `Đã thêm vào giỏ, ${skipped} món không còn bán như cũ` : 'Đã thêm vào giỏ hàng');
      router.push(cartItems.length ? ROUTES.checkout : ROUTES.home);
    },
  });
}
