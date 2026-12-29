import type { PermissionCode } from '@restaurant/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { authApi } from '../api/auth.api';
import { authKeys } from '../api/auth.keys';

export const useCurrentUser = () => useQuery({ queryKey: authKeys.all, queryFn: authApi.getMe });

export function usePermissions() {
  const { data: user } = useCurrentUser();
  return { can: (permission: PermissionCode) => user?.permissions.includes(permission) ?? false };
}

export function useResetSession() {
  const queryClient = useQueryClient();
  return async () => {
    const user = await authApi.getMe();
    queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== authKeys.all[0] });
    queryClient.setQueryData(authKeys.all, user);
    return user;
  };
}

export function useLogout(onLoggedOut: () => void) {
  const resetSession = useResetSession();
  return useApiMutation({
    mutationFn: async () => {
      await authApi.logout();
      onLoggedOut();
      await resetSession();
    },
  });
}
