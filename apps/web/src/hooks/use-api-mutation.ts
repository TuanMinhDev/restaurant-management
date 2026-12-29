import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { notifyError, notifySuccess } from '@/lib/notify';

export interface ApiMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  invalidateKeys?: readonly QueryKey[];
  successMessage?: string;
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error) => void;
}

export function useApiMutation<TData = void, TVariables = void>({
  mutationFn,
  invalidateKeys = [],
  successMessage,
  onSuccess,
  onError = notifyError,
}: ApiMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onError,
    onSuccess: async (data, variables) => {
      await Promise.all(invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) notifySuccess(successMessage);
      onSuccess?.(data, variables);
    },
  });
}
