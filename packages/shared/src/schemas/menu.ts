import { z } from 'zod';
import { PRODUCT_LABELS, PRODUCT_STATUSES } from '../constants/menu';
import { idSchema, moneySchema, nameSchema, optionalText, paginationSchema, timeSchema } from './common';

const sortOrderSchema = z.number().int().min(0).max(9999);

export const categorySchema = z.object({
  name: nameSchema.max(80),
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
  isDrink: z.boolean().default(true),
});

export const productOptionSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên lựa chọn').max(80),
  extraPrice: moneySchema,
});

export const optionGroupSchema = z
  .object({
    name: z.string().trim().min(1, 'Nhập tên nhóm').max(80),
    minSelect: z.number().int().min(0).max(20),
    maxSelect: z.number().int().min(1, 'Tối thiểu 1').max(20),
    options: z.array(productOptionSchema).min(1, 'Thêm ít nhất một lựa chọn').max(30),
  })
  .refine((group) => group.minSelect <= group.maxSelect, {
    path: ['maxSelect'],
    message: 'Số tối đa phải lớn hơn hoặc bằng số tối thiểu',
  })
  .refine((group) => group.maxSelect <= group.options.length, {
    path: ['maxSelect'],
    message: 'Số tối đa vượt quá số lựa chọn',
  });

const IMAGE_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/[\w\-/]+\.(jpg|png|webp)$/;

export const releaseImageSchema = z.object({ url: z.string().regex(IMAGE_URL_PATTERN, 'Ảnh không hợp lệ') });

export const productSchema = z
  .object({
    categoryId: idSchema,
    name: nameSchema,
    description: optionalText(500),
    imageUrl: z
      .string()
      .regex(IMAGE_URL_PATTERN, 'Ảnh không hợp lệ')
      .nullish()
      .transform((value) => value ?? null),
    basePrice: moneySchema,
    label: z
      .enum(PRODUCT_LABELS)
      .nullish()
      .transform((value) => value ?? null),
    status: z.enum(PRODUCT_STATUSES),
    sortOrder: sortOrderSchema,
    availableFrom: z.union([z.literal('').transform(() => null), timeSchema]).nullable(),
    availableTo: z.union([z.literal('').transform(() => null), timeSchema]).nullable(),
    optionGroups: z.array(optionGroupSchema).max(10),
  })
  .refine((product) => Boolean(product.availableFrom) === Boolean(product.availableTo), {
    path: ['availableTo'],
    message: 'Nhập đủ giờ bắt đầu và kết thúc',
  });

export const branchPriceSchema = z.object({ price: moneySchema.nullable() });
export const availabilitySchema = z.object({ isAvailable: z.boolean() });
export const optionAvailabilitySchema = availabilitySchema.extend({ name: z.string().trim().min(1).max(80) });
export const productQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryId: idSchema.optional(),
});

export type CategoryInput = z.input<typeof categorySchema>;
export type ProductInput = z.input<typeof productSchema>;
export type OptionAvailabilityInput = z.input<typeof optionAvailabilitySchema>;
export type ProductQuery = z.input<typeof productQuerySchema>;
