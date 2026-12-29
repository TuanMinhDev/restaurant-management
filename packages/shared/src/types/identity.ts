import type { Gender } from '../constants/customers';
import type { PermissionCode } from '../constants/permissions';
import type { Reference } from './api';

export interface CurrentUser {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  gender: Gender | null;
  birthday: string | null;
  roles: string[];
  permissions: PermissionCode[];
  hasAllBranches: boolean;
  branches: Reference[];
}

export interface UserSummary {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  status: 'ACTIVE' | 'LOCKED';
  roles: Reference[];
  branches: Reference[];
  createdAt: string;
}

export interface RoleDetail {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: PermissionCode[];
}

export interface RoleOption extends Reference {
  code: string;
}

export interface CustomerAddress {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  address: string;
  isDefault: boolean;
}
