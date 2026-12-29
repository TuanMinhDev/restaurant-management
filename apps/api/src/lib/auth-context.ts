import type { PermissionCode } from '@restaurant/shared';
import { forbidden } from './app-error';

export interface AuthContext {
  userId: number;
  sessionId: number;
  fullName: string;
  roles: string[];
  permissions: Set<PermissionCode>;
  hasAllBranches: boolean;
  branchIds: number[];
  ipAddress: string | null;
}

type BranchScope = Pick<AuthContext, 'hasAllBranches' | 'branchIds'>;

export const can = (auth: Pick<AuthContext, 'permissions'>, permission: PermissionCode) =>
  auth.permissions.has(permission);

export function assertPermission(auth: AuthContext, permission: PermissionCode) {
  if (!can(auth, permission)) throw forbidden();
}

export const hasBranchAccess = (scope: BranchScope, branchId: number) =>
  scope.hasAllBranches || scope.branchIds.includes(branchId);

export function assertBranchAccess(scope: BranchScope, branchId: number) {
  if (!hasBranchAccess(scope, branchId)) throw forbidden('Bạn không thuộc chi nhánh này');
}

export function getBranchFilter(scope: BranchScope, branchId?: number): { in: number[] } | undefined {
  if (branchId) {
    assertBranchAccess(scope, branchId);
    return { in: [branchId] };
  }
  return scope.hasAllBranches ? undefined : { in: scope.branchIds };
}

export function assertBranchMember(auth: AuthContext, branchId: number) {
  if (!auth.branchIds.includes(branchId)) throw forbidden('Bạn không làm việc tại chi nhánh này');
}

export function assertCanReview(auth: AuthContext, ownerId: number) {
  if (!auth.hasAllBranches && auth.userId === ownerId) {
    throw forbidden('Bạn không thể tự duyệt yêu cầu của mình');
  }
}
