import { z } from 'zod';
import { KPI_METRICS } from '../constants/performance';
import { monthSchema } from './attendance';
import { idSchema, moneySchema, optionalText, reasonSchema } from './common';

const TOTAL_WEIGHT = 100;

export const kpiTemplateSchema = z.object({
  bonusAmount: moneySchema,
  criteria: z
    .array(
      z.object({
        metric: z.enum(KPI_METRICS),
        label: z.string().trim().min(2, 'Nhập tên tiêu chí').max(120),
        weight: z.number('Nhập trọng số').int('Trọng số là số nguyên').min(1, 'Ít nhất 1%').max(TOTAL_WEIGHT),
        target: z.number('Nhập mục tiêu').min(0, 'Không được âm').max(100_000_000_000),
      }),
    )
    .min(1, 'Thêm ít nhất một tiêu chí')
    .max(12)
    .superRefine((criteria, context) => {
      if (criteria.reduce((sum, { weight }) => sum + weight, 0) !== TOTAL_WEIGHT) {
        context.addIssue({ code: 'custom', path: [], message: 'Tổng trọng số phải bằng 100%' });
      }
      const metrics = new Set<string>();
      criteria.forEach(({ metric }, index) => {
        if (metric !== 'MANUAL_SCORE' && metrics.has(metric)) {
          context.addIssue({ code: 'custom', path: [index, 'metric'], message: 'Chỉ số bị trùng' });
        }
        metrics.add(metric);
      });
    }),
});

export const kpiPeriodSchema = z.object({ branchId: idSchema, month: monthSchema });

export const kpiReviewSchema = z.object({
  comment: optionalText(1000),
  goals: optionalText(1000),
  items: z
    .array(
      z.object({
        id: idSchema,
        actual: z.number('Nhập điểm').min(0, 'Không được âm').max(100, 'Tối đa 100 điểm').nullable(),
        note: optionalText(255),
      }),
    )
    .max(12),
});

export const kpiReplySchema = z.object({ reply: optionalText(1000) });
export const kpiAppealSchema = z.object({ reason: reasonSchema });
export const kpiAppealReviewSchema = z.object({ isAccepted: z.boolean(), response: reasonSchema });

export type KpiTemplateInput = z.input<typeof kpiTemplateSchema>;
export type KpiPeriod = z.input<typeof kpiPeriodSchema>;
export type KpiReviewInput = z.input<typeof kpiReviewSchema>;
export type KpiAppealReviewInput = z.input<typeof kpiAppealReviewSchema>;
