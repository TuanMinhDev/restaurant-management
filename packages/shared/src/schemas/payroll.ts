import { z } from 'zod';
import { ADJUSTMENT_KINDS, ALLOWANCE_KINDS, PAY_TYPES } from '../constants/payroll';
import { REVIEW_STATUSES } from '../constants/workforce';
import { monthSchema } from './attendance';
import { idSchema, moneySchema, nameSchema, optionalIdSchema, paginationSchema, reasonSchema } from './common';

const positiveMoneySchema = moneySchema.min(1000, 'Ít nhất 1.000đ');

export const overtimeSchema = z.object({
  assignmentId: idSchema,
  minutes: z.number('Nhập số phút').int().min(15, 'Ít nhất 15 phút').max(480, 'Tối đa 480 phút'),
  reason: reasonSchema,
});

export const salaryProfileSchema = z.object({
  branchId: idSchema,
  effectiveFrom: monthSchema,
  payType: z.enum(PAY_TYPES),
  baseRate: positiveMoneySchema,
  standardShifts: z.number('Nhập số ca').int().min(1).max(31),
  overtimePercent: z.number('Nhập tỷ lệ').int().min(100, 'Ít nhất 100%').max(400),
  allowances: z
    .array(z.object({ name: nameSchema.max(80), kind: z.enum(ALLOWANCE_KINDS), amount: positiveMoneySchema }))
    .max(10),
});

export const adjustmentSchema = z.object({
  branchId: idSchema,
  userId: optionalIdSchema,
  month: monthSchema,
  kind: z.enum(ADJUSTMENT_KINDS),
  amount: positiveMoneySchema,
  reason: reasonSchema,
});

export const payrollQuerySchema = z.object({ branchId: idSchema, month: monthSchema });
export const salaryQuerySchema = z.object({ branchId: idSchema });
export const adjustmentQuerySchema = paginationSchema.extend({
  scope: z.enum(['mine', 'managed']),
  branchId: idSchema.optional(),
  month: monthSchema.optional(),
  status: z.enum(REVIEW_STATUSES).optional(),
});

export type OvertimeInput = z.input<typeof overtimeSchema>;
export type SalaryProfileInput = z.input<typeof salaryProfileSchema>;
export type AdjustmentInput = z.input<typeof adjustmentSchema>;
export type PayrollQuery = z.input<typeof payrollQuerySchema>;
export type AdjustmentQuery = z.input<typeof adjustmentQuerySchema>;
