import { z } from 'zod';
import { CHECKLIST_MOMENTS } from '../constants/operations';
import { dateSchema, idSchema, nameSchema, optionalText, paginationSchema, timeSchema } from './common';

export const announcementSchema = z.object({
  branchId: idSchema.nullable(),
  title: z.string().trim().min(3, 'Nhập tiêu đề').max(120, 'Tối đa 120 ký tự'),
  body: z.string().trim().min(3, 'Nhập nội dung').max(5000, 'Tối đa 5000 ký tự'),
  isPinned: z.boolean(),
});

export const announcementQuerySchema = paginationSchema;

export const checklistTemplateSchema = z.object({
  name: nameSchema.max(120),
  moment: z.enum(CHECKLIST_MOMENTS),
  dueTime: z
    .union([z.literal(''), timeSchema])
    .nullish()
    .transform((value) => value || null),
  isActive: z.boolean(),
  items: z
    .array(
      z.object({
        id: idSchema.optional(),
        label: z.string().trim().min(2, 'Nhập việc cần làm').max(190, 'Tối đa 190 ký tự'),
      }),
    )
    .min(1, 'Thêm ít nhất một việc')
    .max(50),
});

export const checklistQuerySchema = z.object({ branchId: idSchema, date: dateSchema });
export const checklistCheckSchema = z.object({ isChecked: z.boolean(), note: optionalText(255) });

export type AnnouncementInput = z.input<typeof announcementSchema>;
export type AnnouncementQuery = z.input<typeof announcementQuerySchema>;
export type ChecklistTemplateInput = z.input<typeof checklistTemplateSchema>;
export type ChecklistQuery = z.input<typeof checklistQuerySchema>;
