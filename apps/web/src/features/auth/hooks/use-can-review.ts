import type { PermissionCode } from '@restaurant/shared';
import { useCurrentUser, usePermissions } from './use-auth';

export function useCanReview(permission: PermissionCode) {
  const { data: user } = useCurrentUser();
  const { can } = usePermissions();
  return (ownerId: number) => can(permission) && (user?.id !== ownerId || Boolean(user?.hasAllBranches));
}
