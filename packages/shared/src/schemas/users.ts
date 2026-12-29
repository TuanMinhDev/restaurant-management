import { z } from 'zod';
import { ALL_PERMISSIONS, type PermissionCode } from '../constants/permissions';
import { emailSchema, passwordSchema } from './auth';
import { addressSchema, idSchema, nameSchema, optionalText, paginationSchema, phoneSchema } from './common';

const userFields = {
  fullName: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  roleIds: z.array(idSchema).min(1, 'Chọn ít nhất một vai trò').max(10),
  branchIds: z.array(idSchema).max(200),
};

export const createUserSchema = z.object({ ...userFields, password: passwordSchema });
export const updateUserSchema = z.object(userFields);
export const updateUserStatusSchema = z.object({ status: z.enum(['ACTIVE', 'LOCKED']) });
export const resetPasswordSchema = z.object({ password: passwordSchema });
export const userQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  roleId: idSchema.optional(),
  branchId: idSchema.optional(),
});

const permissionSchema = z.enum(ALL_PERMISSIONS as [PermissionCode, ...PermissionCode[]]);

export const roleSchema = z.object({
  name: nameSchema.max(80),
  description: optionalText(255),
  permissions: z.array(permissionSchema),
});

export const customerAddressSchema = z.object({
  label: z.string().trim().min(1, 'Nhập tên gợi nhớ').max(60),
  recipientName: nameSchema,
  phone: phoneSchema,
  address: addressSchema,
  isDefault: z.boolean().default(false),
});

export type CreateUserInput = z.input<typeof createUserSchema>;
export type UpdateUserInput = z.input<typeof updateUserSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
export type UserQuery = z.input<typeof userQuerySchema>;
export type RoleInput = z.input<typeof roleSchema>;
export type CustomerAddressInput = z.input<typeof customerAddressSchema>;
