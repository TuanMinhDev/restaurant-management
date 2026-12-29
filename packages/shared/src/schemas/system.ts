import { z } from 'zod';
import { dateSchema, idSchema, paginationSchema } from './common';

export const auditQuerySchema = paginationSchema.extend({
  entity: z.string().max(40).optional(),
  actor: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});

export const overviewQuerySchema = z
  .object({ branchId: idSchema.optional(), from: dateSchema, to: dateSchema })
  .refine((query) => query.from <= query.to, { path: ['to'], message: 'Khoảng ngày không hợp lệ' })
  .refine((query) => Date.parse(query.to) - Date.parse(query.from) <= 366 * 86_400_000, {
    path: ['to'],
    message: 'Chọn tối đa một năm',
  });

export type AuditQuery = z.input<typeof auditQuerySchema>;
export type OverviewQuery = z.input<typeof overviewQuerySchema>;
