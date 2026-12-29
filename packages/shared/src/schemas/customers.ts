import { z } from 'zod';
import { COMPLAINT_KINDS, COMPLAINT_STATUSES, LOYALTY_TIERS, VOUCHER_KINDS } from '../constants/customers';
import { ORDER_TYPES } from '../constants/orders';
import {
  dateSchema,
  idSchema,
  moneySchema,
  nameSchema,
  optionalIdSchema,
  optionalText,
  paginationSchema,
  phoneSchema,
  reasonSchema,
} from './common';
import { optionalPhoneSchema } from './dining';

export const voucherCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,30}$/, 'Mã gồm 4 đến 30 chữ cái hoặc số, không dấu');

export const voucherSchema = z
  .object({
    code: voucherCodeSchema,
    name: nameSchema,
    kind: z.enum(VOUCHER_KINDS),
    value: moneySchema,
    maxDiscount: moneySchema.nullable(),
    minSubtotal: moneySchema,
    branchId: optionalIdSchema,
    orderType: z.enum(ORDER_TYPES).nullable(),
    minTier: z.enum(LOYALTY_TIERS),
    isFirstOrder: z.boolean(),
    isPublic: z.boolean(),
    isActive: z.boolean(),
    startsOn: dateSchema,
    endsOn: dateSchema,
    usageLimit: z.number().int().min(1).max(1_000_000).nullable(),
    perCustomerLimit: z.number('Nhập số lần').int().min(1).max(1000),
  })
  .superRefine(({ kind, value, startsOn, endsOn }, context) => {
    if (kind === 'PERCENT' && (value < 1 || value > 100)) {
      context.addIssue({ code: 'custom', path: ['value'], message: 'Phần trăm từ 1 đến 100' });
    }
    if (kind === 'AMOUNT' && value < 1000) {
      context.addIssue({ code: 'custom', path: ['value'], message: 'Ít nhất 1.000đ' });
    }
    if (endsOn < startsOn) {
      context.addIssue({ code: 'custom', path: ['endsOn'], message: 'Ngày kết thúc phải sau ngày bắt đầu' });
    }
  });

export const voucherQuerySchema = paginationSchema.extend({ search: z.string().trim().max(60).optional() });

export const promotionPreviewSchema = z.object({
  branchId: idSchema,
  type: z.enum(ORDER_TYPES),
  subtotal: moneySchema,
  voucherCode: optionalText(30),
  pointsUsed: z.number().int().min(0).max(100_000),
  customerPhone: optionalPhoneSchema,
  isStaffOrder: z.boolean().default(false),
});

export const customerQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(60).optional(),
  tier: z.enum(LOYALTY_TIERS).optional(),
});
export const customerLookupSchema = z.object({ phone: phoneSchema });
export const customerNoteSchema = z.object({ note: optionalText(500) });
export const pointAdjustmentSchema = z.object({
  points: z
    .number('Nhập số điểm')
    .int()
    .min(-10_000)
    .max(10_000)
    .refine((value) => value !== 0, 'Số điểm phải khác 0'),
  reason: reasonSchema,
});
export const personalVoucherSchema = z.object({
  amount: moneySchema.min(1000, 'Ít nhất 1.000đ'),
  validDays: z.number('Nhập số ngày').int().min(1).max(365),
  reason: reasonSchema,
});

export const orderReviewSchema = z.object({
  orderId: idSchema,
  rating: z.number('Chọn số sao').int().min(1, 'Chọn số sao').max(5),
  comment: optionalText(1000),
});
export const reviewQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  maxRating: z.coerce.number().int().min(1).max(5).optional(),
});
export const reviewReplySchema = z.object({ reply: z.string().trim().min(2, 'Nhập nội dung trả lời').max(1000) });
export const reviewVisibilitySchema = z.object({ isHidden: z.boolean() });

export const customerComplaintSchema = z.object({
  orderId: idSchema,
  kind: z.enum(COMPLAINT_KINDS),
  description: z.string().trim().min(10, 'Mô tả ít nhất 10 ký tự').max(1000),
});
export const staffComplaintSchema = z.object({
  branchId: idSchema,
  orderCode: optionalText(20),
  customerName: nameSchema,
  customerPhone: optionalPhoneSchema,
  kind: z.enum(COMPLAINT_KINDS),
  description: z.string().trim().min(10, 'Mô tả ít nhất 10 ký tự').max(1000),
});
export const complaintQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  status: z.enum(COMPLAINT_STATUSES).optional(),
});
export const complaintAssignSchema = z.object({ assigneeId: idSchema });
export const complaintResolveSchema = z.object({
  isAccepted: z.boolean(),
  resolution: z.string().trim().min(5, 'Nhập cách giải quyết').max(1000),
  compensation: moneySchema,
});

export type VoucherInput = z.input<typeof voucherSchema>;
export type VoucherQuery = z.input<typeof voucherQuerySchema>;
export type PromotionPreviewInput = z.input<typeof promotionPreviewSchema>;
export type CustomerQuery = z.input<typeof customerQuerySchema>;
export type PointAdjustmentInput = z.input<typeof pointAdjustmentSchema>;
export type PersonalVoucherInput = z.input<typeof personalVoucherSchema>;
export type OrderReviewInput = z.input<typeof orderReviewSchema>;
export type ReviewQuery = z.input<typeof reviewQuerySchema>;
export type CustomerComplaintInput = z.input<typeof customerComplaintSchema>;
export type StaffComplaintInput = z.input<typeof staffComplaintSchema>;
export type ComplaintQuery = z.input<typeof complaintQuerySchema>;
export type ComplaintResolveInput = z.input<typeof complaintResolveSchema>;
