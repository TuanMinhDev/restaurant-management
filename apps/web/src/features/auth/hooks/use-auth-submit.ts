import { useRouter } from 'next/navigation';
import { useQueryParams } from '@/hooks/use-route';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { getSafeRedirect } from '../lib';
import { useResetSession } from './use-auth';

interface ErrorTarget {
  setErrors: (errors: Record<string, string>) => void;
}

export function useAuthSubmit<TInput>(form: ErrorTarget, submit: (input: TInput) => Promise<void>) {
  const router = useRouter();
  const searchParams = useQueryParams();
  const resetSession = useResetSession();
  return useFormMutation(form, {
    mutationFn: async (input: TInput) => {
      await submit(input);
      return resetSession();
    },
    onSuccess: (user) => {
      if (user) router.replace(getSafeRedirect(searchParams.get('next'), user));
    },
  });
}
