import type { ApiErrorBody } from '@restaurant/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { branchKeys } from '@/features/branches/api/branch.keys';
import { menuKeys } from '@/features/menu/api/menu.keys';
import { ORDER_LINKED_KEYS, promotionPreviewKeys } from '@/features/service/api/service.keys';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { createUuid } from '@/lib/create-uuid';
import { ApiError } from '@/lib/http-client';
import { notifyError } from '@/lib/notify';
import { orderKeys } from '../api/order.keys';

const STALE_MENU_CODES: ApiErrorBody['code'][] = ['PRICE_CHANGED', 'MENU_CHANGED', 'BRANCH_CLOSED'];

interface PlaceOrderOptions<TInput, TOrder> {
  submit: (input: TInput) => Promise<TOrder>;
  onSuccess: (order: TOrder) => void;
  onFieldErrors?: (errors: Record<string, string>) => void;
}

export function usePlaceOrder<TInput extends { clientRequestId: string }, TOrder>({
  submit,
  onSuccess,
  onFieldErrors,
}: PlaceOrderOptions<TInput, TOrder>) {
  const queryClient = useQueryClient();
  const [clientRequestId, setClientRequestId] = useState(createUuid);
  const mutation = useApiMutation({
    mutationFn: (input: Omit<TInput, 'clientRequestId'>) => submit({ ...input, clientRequestId } as TInput),
    invalidateKeys: [orderKeys.all, promotionPreviewKeys.all, ...ORDER_LINKED_KEYS],
    onSuccess: (order) => {
      setClientRequestId(createUuid());
      onSuccess(order);
    },
    onError: (error) => {
      notifyError(error);
      if (!(error instanceof ApiError)) return;
      onFieldErrors?.(error.fields);
      if (STALE_MENU_CODES.includes(error.code)) {
        void queryClient.invalidateQueries({ queryKey: menuKeys.all });
        void queryClient.invalidateQueries({ queryKey: branchKeys.all });
        void queryClient.invalidateQueries({ queryKey: promotionPreviewKeys.all });
      }
    },
  });
  return mutation;
}
