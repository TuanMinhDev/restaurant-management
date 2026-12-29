import { z } from 'zod';
import { EMPLOYMENT_STATUSES, EMPLOYMENT_TYPES, LEAVE_TYPES, SCHEDULE_SOURCES } from '../constants/workforce';
import { getWeekStart } from '../utils/calendar';
import {
  dateSchema,
  idSchema,
  nameSchema,
  optionalDateSchema,
  optionalText,
  paginationSchema,
  reasonSchema,
  timeSchema,
} from './common';

const MAX_LEAVE_DAYS = 60;
const DAY_MS = 86_400_000;

export const weekSchema = dateSchema.refine((date) => getWeekStart(date) === date, 'Tuần phải bắt đầu từ thứ Hai');

export const positionSchema = z.object({ name: nameSchema.max(80), isActive: z.boolean() });

export const employeeSchema = z.object({
  positionIds: z.array(idSchema).max(20),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  status: z.enum(EMPLOYMENT_STATUSES),
  hiredOn: optionalDateSchema,
  contractEndsOn: optionalDateSchema,
  emergencyContact: optionalText(190),
  note: optionalText(500),
});

export const employeeQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  branchId: idSchema.optional(),
  positionId: idSchema.optional(),
});

const requirementsSchema = z
  .array(z.object({ positionId: idSchema, quantity: z.number().int().min(1, 'Ít nhất 1').max(50) }))
  .max(20)
  .refine((items) => new Set(items.map(({ positionId }) => positionId)).size === items.length, 'Vị trí bị trùng');

const shiftFields = {
  name: nameSchema.max(80),
  startTime: timeSchema,
  endTime: timeSchema,
  breakMinutes: z.number().int().min(0).max(240),
  requirements: requirementsSchema,
};

const hasDuration = (shift: { startTime: string; endTime: string }) => shift.startTime !== shift.endTime;
const durationRule = { path: ['endTime'], message: 'Giờ kết thúc phải khác giờ bắt đầu' };

export const shiftTemplateSchema = z.object(shiftFields).refine(hasDuration, durationRule);
export const shiftSchema = z.object({ ...shiftFields, date: dateSchema }).refine(hasDuration, durationRule);
export const branchQuerySchema = z.object({ branchId: idSchema });
export const weekQuerySchema = z.object({ weekStart: weekSchema });
export const scheduleQuerySchema = branchQuerySchema.extend({ weekStart: weekSchema });
export const createScheduleSchema = scheduleQuerySchema.extend({
  registrationDeadline: z.iso.datetime(),
  source: z.enum(SCHEDULE_SOURCES),
});
export const scheduleDeadlineSchema = z.object({ registrationDeadline: z.iso.datetime() });
export const assignmentSchema = z.object({ userId: idSchema, positionId: idSchema });
export const registrationReviewSchema = z.object({ status: z.enum(['PENDING', 'STANDBY', 'REJECTED']) });

export const shiftRegistrationSchema = z.object({ shiftId: idSchema, note: optionalText(255) });
export const unavailabilitySchema = z.object({ date: dateSchema, isUnavailable: z.boolean(), note: optionalText(255) });

export const shiftSwapSchema = z.object({
  sourceAssignmentId: idSchema,
  coworkerId: idSchema,
  targetAssignmentId: idSchema.nullable(),
  reason: reasonSchema,
});
export const acceptSchema = z.object({ isAccepted: z.boolean() });

export const reviewSchema = z
  .object({ isApproved: z.boolean(), note: optionalText(255) })
  .refine((review) => review.isApproved || Boolean(review.note), { path: ['note'], message: 'Nhập lý do từ chối' });

export const leaveRequestSchema = z
  .object({ type: z.enum(LEAVE_TYPES), startDate: dateSchema, endDate: dateSchema, reason: reasonSchema })
  .refine((leave) => leave.startDate <= leave.endDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc phải từ ngày bắt đầu trở đi',
  })
  .refine((leave) => Date.parse(leave.endDate) - Date.parse(leave.startDate) < MAX_LEAVE_DAYS * DAY_MS, {
    path: ['endDate'],
    message: `Mỗi đơn tối đa ${MAX_LEAVE_DAYS} ngày`,
  });

export const requestQuerySchema = paginationSchema.extend({
  scope: z.enum(['mine', 'managed']).default('mine'),
  isPending: z.stringbool().optional(),
  branchId: idSchema.optional(),
});

export type PositionInput = z.input<typeof positionSchema>;
export type EmployeeInput = z.input<typeof employeeSchema>;
export type EmployeeQuery = z.input<typeof employeeQuerySchema>;
export type ShiftTemplateInput = z.input<typeof shiftTemplateSchema>;
export type ShiftInput = z.input<typeof shiftSchema>;
export type ScheduleQuery = z.input<typeof scheduleQuerySchema>;
export type CreateScheduleInput = z.input<typeof createScheduleSchema>;
export type AssignmentInput = z.input<typeof assignmentSchema>;
export type ShiftSwapInput = z.input<typeof shiftSwapSchema>;
export type ReviewInput = z.input<typeof reviewSchema>;
export type LeaveRequestInput = z.input<typeof leaveRequestSchema>;
export type RequestQuery = Omit<z.input<typeof requestQuerySchema>, 'isPending'> & { isPending?: boolean };
