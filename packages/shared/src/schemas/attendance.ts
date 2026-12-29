import { z } from 'zod';
import { idSchema, moneySchema, dateSchema, optionalText, paginationSchema, reasonSchema, timeSchema } from './common';

const optionalTimeSchema = z
  .union([z.literal(''), timeSchema])
  .nullish()
  .transform((value) => value || null);

export const attendanceActionSchema = z.object({ assignmentId: idSchema });

export const attendanceRequestSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.enum(['CHECK_IN', 'CHECK_OUT']), assignmentId: idSchema, reason: reasonSchema }),
  z
    .object({
      kind: z.literal('CORRECTION'),
      assignmentId: idSchema,
      checkInTime: optionalTimeSchema,
      checkOutTime: optionalTimeSchema,
      reason: reasonSchema,
    })
    .refine((request) => request.checkInTime || request.checkOutTime, {
      path: ['checkInTime'],
      message: 'Nhập ít nhất một giờ cần sửa',
    }),
]);

export const attendanceQuerySchema = paginationSchema.extend({ branchId: idSchema, date: dateSchema });

export const attendanceSummaryQuerySchema = z.object({ branchId: idSchema, date: dateSchema });

export const networkSchema = z.object({
  address: z
    .string()
    .trim()
    .pipe(z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()], 'Nhập địa chỉ IP hoặc dải IP hợp lệ')),
  label: z.string().trim().min(1, 'Nhập tên mạng').max(80),
});

export const attendancePolicySchema = z.object({
  earlyCheckInMinutes: z.number().int().min(0).max(180),
  lateGraceMinutes: z.number().int().min(0).max(60),
});

export const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Tháng không hợp lệ');
export const monthQuerySchema = z.object({ month: monthSchema });
export const timesheetQuerySchema = monthQuerySchema.extend({ branchId: idSchema });
export const unlockTimesheetSchema = timesheetQuerySchema.extend({ reason: reasonSchema });

export const handoverSchema = z.object({
  branchId: idSchema,
  toUserId: idSchema,
  shiftName: z.string().trim().min(1, 'Nhập tên ca').max(80),
  openingCash: moneySchema,
  closingCash: moneySchema,
  inventoryNote: optionalText(500),
  equipmentNote: optionalText(500),
  issueNote: optionalText(500),
});

export const handoverResponseSchema = z
  .object({ isAccepted: z.boolean(), note: optionalText(255) })
  .refine((response) => response.isAccepted || Boolean(response.note), {
    path: ['note'],
    message: 'Ghi rõ điểm chưa khớp',
  });

export const handoverReviewSchema = z.object({ note: optionalText(255) });
export const handoverQuerySchema = paginationSchema.extend({ branchId: idSchema.optional() });

export type AttendanceRequestInput = z.input<typeof attendanceRequestSchema>;
export type AttendanceQuery = z.input<typeof attendanceQuerySchema>;
export type AttendanceSummaryQuery = z.input<typeof attendanceSummaryQuerySchema>;
export type NetworkInput = z.input<typeof networkSchema>;
export type AttendancePolicyInput = z.input<typeof attendancePolicySchema>;
export type TimesheetQuery = z.input<typeof timesheetQuerySchema>;
export type UnlockTimesheetInput = z.input<typeof unlockTimesheetSchema>;
export type HandoverInput = z.input<typeof handoverSchema>;
export type HandoverResponseInput = z.input<typeof handoverResponseSchema>;
export type HandoverQuery = z.input<typeof handoverQuerySchema>;
