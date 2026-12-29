import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '../constants/facility';
import { dateSchema, idSchema, moneySchema, optionalText, paginationSchema, reasonSchema } from './common';

export const openCashSessionSchema = z.object({ branchId: idSchema, openingFloat: moneySchema });

export const cashMovementSchema = z.object({
  kind: z.enum(['CASH_IN', 'CASH_OUT']),
  amount: moneySchema.min(1000, 'Ít nhất 1.000đ'),
  reason: reasonSchema,
  expenseCategory: z.enum(EXPENSE_CATEGORIES).nullable().default(null),
});

export const closeCashSessionSchema = z.object({ countedCash: moneySchema, note: optionalText(255) });
export const cashReviewSchema = z.object({ note: optionalText(255) });
export const cashSessionQuerySchema = paginationSchema.extend({ branchId: idSchema.optional() });
export const bankTransferQuerySchema = z.object({ branchId: idSchema, date: dateSchema });
export const reconcileSchema = z.object({ isReconciled: z.boolean() });

export type OpenCashSessionInput = z.input<typeof openCashSessionSchema>;
export type CashMovementInput = z.input<typeof cashMovementSchema>;
export type CloseCashSessionInput = z.input<typeof closeCashSessionSchema>;
export type CashSessionQuery = z.input<typeof cashSessionQuerySchema>;
export type BankTransferQuery = z.input<typeof bankTransferQuerySchema>;
