import { z } from 'zod';
import {
  ASSET_STATUSES,
  EXPENSE_CATEGORIES,
  INCIDENT_KINDS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  MAINTENANCE_KINDS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../constants/facility';
import { PAYMENT_METHODS } from '../constants/orders';
import { REVIEW_STATUSES } from '../constants/workforce';
import {
  dateSchema,
  idSchema,
  moneySchema,
  nameSchema,
  optionalDateSchema,
  optionalIdSchema,
  optionalText,
  paginationSchema,
  reasonSchema,
} from './common';

const dateTimeSchema = z.iso.datetime('Chọn ngày giờ').transform((value) => new Date(value));
const titleSchema = z.string().trim().min(3, 'Nhập ít nhất 3 ký tự').max(160);

export const taskSchema = z.object({
  branchId: idSchema,
  title: titleSchema,
  description: optionalText(1000),
  priority: z.enum(TASK_PRIORITIES),
  assigneeId: optionalIdSchema,
  dueAt: dateTimeSchema.nullable(),
});
export const taskStatusSchema = z.object({
  status: z.enum(['TODO', 'DOING', 'DONE', 'CANCELLED']),
  note: optionalText(500),
});
export const taskQuerySchema = paginationSchema.extend({
  scope: z.enum(['mine', 'managed']),
  branchId: idSchema.optional(),
  status: z.enum(TASK_STATUSES).optional(),
});

export const incidentSchema = z.object({
  branchId: idSchema,
  assetId: optionalIdSchema,
  kind: z.enum(INCIDENT_KINDS),
  severity: z.enum(INCIDENT_SEVERITIES),
  title: titleSchema,
  description: z.string().trim().min(5, 'Mô tả sự cố').max(1000),
  occurredAt: dateTimeSchema,
});
export const incidentQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  status: z.enum(INCIDENT_STATUSES).optional(),
});
export const incidentAssignSchema = z.object({ assigneeId: idSchema });
export const incidentResolveSchema = z.object({ resolution: z.string().trim().min(5, 'Nhập cách xử lý').max(1000) });

export const assetSchema = z.object({
  branchId: idSchema,
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,30}$/, 'Mã gồm chữ cái, số và dấu gạch ngang'),
  name: nameSchema,
  groupName: nameSchema.max(80),
  serialNumber: optionalText(80),
  purchasedOn: optionalDateSchema,
  purchasePrice: moneySchema,
  warrantyUntil: optionalDateSchema,
  status: z.enum(ASSET_STATUSES),
  maintenanceDays: z.number().int().min(1).max(1095).nullable(),
  nextMaintenanceOn: optionalDateSchema,
  note: optionalText(500),
});
export const assetQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  search: z.string().trim().max(60).optional(),
});
export const maintenanceSchema = z.object({
  kind: z.enum(MAINTENANCE_KINDS),
  performedOn: dateSchema,
  vendor: optionalText(120),
  cost: moneySchema,
  method: z.enum(PAYMENT_METHODS),
  note: reasonSchema,
});

export const expenseSchema = z.object({
  branchId: idSchema,
  category: z.enum(EXPENSE_CATEGORIES),
  amount: moneySchema.min(1000, 'Ít nhất 1.000đ'),
  spentOn: dateSchema,
  description: reasonSchema,
  vendor: optionalText(120),
  method: z.enum(PAYMENT_METHODS),
});
export const expenseQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  status: z.enum(REVIEW_STATUSES).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});

export type TaskInput = z.input<typeof taskSchema>;
export type TaskStatusInput = z.input<typeof taskStatusSchema>;
export type TaskQuery = z.input<typeof taskQuerySchema>;
export type IncidentInput = z.input<typeof incidentSchema>;
export type IncidentQuery = z.input<typeof incidentQuerySchema>;
export type AssetInput = z.input<typeof assetSchema>;
export type AssetQuery = z.input<typeof assetQuerySchema>;
export type MaintenanceInput = z.input<typeof maintenanceSchema>;
export type ExpenseInput = z.input<typeof expenseSchema>;
export type ExpenseQuery = z.input<typeof expenseQuerySchema>;
