import { z } from 'zod';
import { addressSchema, moneySchema, nameSchema, optionalText, phoneSchema, timeSchema } from './common';

export const branchSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,20}$/, 'Mã gồm 2-20 chữ không dấu, số hoặc dấu gạch'),
  name: nameSchema,
  address: addressSchema,
  phone: phoneSchema,
  openTime: timeSchema,
  closeTime: timeSchema,
  deliveryFee: moneySchema,
  deliveryArea: optionalText(255),
  minDeliverySubtotal: moneySchema,
  freeDeliverySubtotal: moneySchema.nullable(),
  bankName: optionalText(80),
  bankAccountNumber: optionalText(40),
  bankAccountName: optionalText(120),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export const acceptingOrdersSchema = z.object({ isAcceptingOrders: z.boolean() });

export type BranchInput = z.input<typeof branchSchema>;
