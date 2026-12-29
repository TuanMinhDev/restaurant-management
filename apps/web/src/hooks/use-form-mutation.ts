import { ApiError } from '@/lib/http-client';
import { notifyError } from '@/lib/notify';
import { type ApiMutationOptions, useApiMutation } from './use-api-mutation';

interface ErrorTarget {
  setErrors: (errors: Record<string, string>) => void;
}

export function useFormMutation<TData = void, TVariables = void>(
  form: ErrorTarget,
  options: Omit<ApiMutationOptions<TData, TVariables>, 'onError'>,
) {
  return useApiMutation<TData, TVariables>({
    ...options,
    onError: (error) => {
      if (error instanceof ApiError && Object.keys(error.fields).length) form.setErrors(error.fields);
      else notifyError(error);
    },
  });
}
