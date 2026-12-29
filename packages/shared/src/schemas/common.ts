import { z } from 'zod';

const MAX_MONEY = 100_000_000;

export const idSchema = z.coerce.number<number | string | null>('Chọn một mục').int().positive('Chọn một mục');
export const moneySchema = z
  .number('Nhập số tiền')
  .int('Số tiền phải là số nguyên')
  .min(0, 'Số tiền không được âm')
  .max(MAX_MONEY, 'Số tiền quá lớn');
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ phải có dạng HH:mm');
export const dateSchema = z.iso.date('Ngày không hợp lệ');
export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s.-]/g, ''))
  .pipe(z.string().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 số, bắt đầu bằng 0'));
export const nameSchema = z.string().trim().min(2, 'Nhập ít nhất 2 ký tự').max(120, 'Tối đa 120 ký tự');
export const addressSchema = z.string().trim().min(5, 'Nhập địa chỉ đầy đủ').max(255, 'Tối đa 255 ký tự');
export const reasonSchema = z.string().trim().min(3, 'Nhập lý do').max(255, 'Tối đa 255 ký tự');
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .nullish()
    .transform((value) => value || null);

export const optionalDateSchema = z
  .union([z.literal(''), dateSchema])
  .nullish()
  .transform((value) => value || null);
export const optionalIdSchema = idSchema
  .or(z.literal('').transform(() => null))
  .nullish()
  .transform((value) => value ?? null);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamSchema = z.object({ id: idSchema });
export const reasonBodySchema = z.object({ reason: reasonSchema });
