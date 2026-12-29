import { z } from 'zod';
import { DEFAULT_ORDERS_PER_STAFF_HOUR } from '../constants/insights';
import { monthSchema } from './attendance';
import { dateSchema, idSchema } from './common';

export const monthlyReportQuerySchema = z.object({ branchId: idSchema.optional(), month: monthSchema });
export const staffingQuerySchema = z.object({
  branchId: idSchema,
  weekStart: dateSchema,
  ordersPerStaffHour: z.coerce.number().int().min(1).max(100).default(DEFAULT_ORDERS_PER_STAFF_HOUR),
});

export type MonthlyReportQuery = z.input<typeof monthlyReportQuerySchema>;
export type StaffingQuery = z.input<typeof staffingQuerySchema>;
