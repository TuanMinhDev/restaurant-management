import type { QueryKey } from '@tanstack/react-query';
import { type ApiMutationOptions, useApiMutation } from './use-api-mutation';
import { useFormMutation } from './use-form-mutation';

type Options<TData, TVariables> = Omit<ApiMutationOptions<TData, TVariables>, 'invalidateKeys'>;

export function createDomainMutations(invalidateKeys: readonly QueryKey[]) {
  return {
    useDomainMutation: <TData = void, TVariables = void>(options: Options<TData, TVariables>) =>
      useApiMutation<TData, TVariables>({ ...options, invalidateKeys }),
    useDomainFormMutation: <TData = void, TVariables = void>(
      form: Parameters<typeof useFormMutation>[0],
      options: Omit<Options<TData, TVariables>, 'onError'>,
    ) => useFormMutation<TData, TVariables>(form, { ...options, invalidateKeys }),
  };
}
