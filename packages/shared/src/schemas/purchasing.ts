import { z } from 'zod';
import { PURCHASE_ORDER_STATUSES } from '../constants/inventory';
import { PAYMENT_METHODS } from '../constants/orders';
import {
  dateSchema,
  idSchema,
  moneySchema,
  nameSchema,
  optionalDateSchema,
  optionalIdSchema,
  optionalText,
  paginationSchema,
  phoneSchema,
  reasonSchema,
} from './common';
import { codeSchema, linesOf, quantitySchema } from './inventory';

const unitNameSchema = z.string().trim().min(1, 'Chọn đơn vị').max(20);

export const supplierSchema = z.object({
  code: codeSchema,
  name: nameSchema,
  contactName: optionalText(120),
  phone: z
    .union([z.literal(''), phoneSchema])
    .nullish()
    .transform((value) => value || null),
  email: z
    .union([z.literal(''), z.email('Email không hợp lệ').max(190)])
    .nullish()
    .transform((value) => value || null),
  address: optionalText(255),
  taxCode: optionalText(20),
  paymentTermDays: z.number('Nhập số ngày').int().min(0).max(365),
  note: optionalText(500),
  isActive: z.boolean(),
});

export const supplierItemSchema = z.object({ itemId: idSchema, unitName: unitNameSchema, price: moneySchema });

export const purchaseRequestSchema = z.object({
  warehouseId: idSchema,
  neededOn: optionalDateSchema,
  reason: reasonSchema,
  items: linesOf(z.object({ itemId: idSchema, quantity: quantitySchema })),
});

export const purchaseOrderSchema = z.object({
  supplierId: idSchema,
  warehouseId: idSchema,
  requestId: optionalIdSchema,
  expectedOn: optionalDateSchema,
  note: optionalText(255),
  items: linesOf(
    z.object({ itemId: idSchema, unitName: unitNameSchema, quantity: quantitySchema, unitPrice: moneySchema }),
  ),
});

export const purchaseOrderQuerySchema = paginationSchema.extend({
  warehouseId: idSchema.optional(),
  supplierId: idSchema.optional(),
  status: z.enum(PURCHASE_ORDER_STATUSES).optional(),
});

export const purchaseOrderActionSchema = z
  .object({ action: z.enum(['CONFIRM', 'CLOSE', 'CANCEL']), reason: z.union([z.null(), reasonSchema]) })
  .refine(({ action, reason }) => action === 'CONFIRM' || reason, { path: ['reason'], message: 'Nhập lý do' });

export const warehouseQuerySchema = z.object({ warehouseId: idSchema });

export const invoiceQuerySchema = paginationSchema.extend({
  supplierId: idSchema.optional(),
  isUnpaid: z.stringbool().optional(),
});

export const supplierPaymentSchema = z.object({
  amount: moneySchema.min(1, 'Nhập số tiền'),
  method: z.enum(PAYMENT_METHODS),
  paidOn: dateSchema,
  note: optionalText(255),
});

export type SupplierInput = z.input<typeof supplierSchema>;
export type SupplierItemInput = z.input<typeof supplierItemSchema>;
export type PurchaseRequestInput = z.input<typeof purchaseRequestSchema>;
export type PurchaseOrderInput = z.input<typeof purchaseOrderSchema>;
export type PurchaseOrderQuery = z.input<typeof purchaseOrderQuerySchema>;
export type PurchaseOrderActionInput = z.input<typeof purchaseOrderActionSchema>;
export type InvoiceQuery = Omit<z.input<typeof invoiceQuerySchema>, 'isUnpaid'> & { isUnpaid?: boolean };
export type SupplierPaymentInput = z.input<typeof supplierPaymentSchema>;
