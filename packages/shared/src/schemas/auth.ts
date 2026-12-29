import { z } from 'zod';
import { nameSchema, phoneSchema } from './common';

export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu ít nhất 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')
  .regex(/[A-Za-z]/, 'Mật khẩu cần có chữ')
  .regex(/\d/, 'Mật khẩu cần có số');

export const emailSchema = z
  .union([z.literal(''), z.email('Email không hợp lệ').max(190)])
  .nullish()
  .transform((value) => value?.toLowerCase() || null);

export const loginSchema = z.object({ phone: phoneSchema, password: z.string().min(1, 'Nhập mật khẩu').max(72) });

export const registerSchema = z.object({ fullName: nameSchema, phone: phoneSchema, password: passwordSchema });

export const updateProfileSchema = z.object({ fullName: nameSchema, email: emailSchema });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại').max(72),
  newPassword: passwordSchema,
});

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
