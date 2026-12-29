import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/orders';
import { dateSchema, idSchema, nameSchema, optionalIdSchema, optionalText, phoneSchema } from './common';
import { orderFields } from './orders';

const guestsSchema = z.number('Nhập số khách').int().min(1, 'Ít nhất 1 khách').max(100, 'Tối đa 100 khách');

export const optionalPhoneSchema = z
  .union([z.literal('').transform(() => null), phoneSchema])
  .nullish()
  .transform((value) => value ?? null);

export const diningAreaSchema = z.object({
  branchId: idSchema,
  name: nameSchema.max(80),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const diningTableSchema = z.object({
  areaId: idSchema,
  name: z.string().trim().min(1, 'Nhập tên bàn').max(40),
  seats: z.number('Nhập số ghế').int().min(1).max(100),
  isActive: z.boolean(),
});

export const openTableSchema = z.object({
  tableId: idSchema,
  guests: guestsSchema,
  customerPhone: optionalPhoneSchema,
});

export const tableOrderSchema = z.object({
  clientRequestId: orderFields.clientRequestId,
  items: orderFields.items,
  expectedTotal: orderFields.expectedTotal,
  note: optionalText(500),
});

export const moveTableSchema = z.object({ tableId: idSchema });
export const mergeTableSchema = z.object({ targetSessionId: idSchema });

export const payTableSchema = z.object({
  orderIds: z.array(idSchema).min(1, 'Chọn ít nhất một lượt gọi').max(50),
  method: z.enum(PAYMENT_METHODS),
  reference: optionalText(120),
  voucherCode: optionalText(30),
  expectedTotal: z.number().int().min(0),
});

const reservationFields = {
  branchId: idSchema,
  customerName: nameSchema,
  customerPhone: phoneSchema,
  guests: guestsSchema,
  startsAt: z.iso.datetime('Chọn ngày giờ').transform((value) => new Date(value)),
  note: optionalText(255),
};

export const customerReservationSchema = z.object(reservationFields);
export const staffReservationSchema = z.object({
  ...reservationFields,
  tableId: optionalIdSchema,
  isWaitlist: z.boolean().default(false),
});
export const reservationQuerySchema = z.object({ branchId: idSchema, date: dateSchema });
export const assignTableSchema = z.object({ tableId: idSchema });

export type DiningAreaInput = z.input<typeof diningAreaSchema>;
export type DiningTableInput = z.input<typeof diningTableSchema>;
export type OpenTableInput = z.input<typeof openTableSchema>;
export type TableOrderInput = z.input<typeof tableOrderSchema>;
export type PayTableInput = z.input<typeof payTableSchema>;
export type CustomerReservationInput = z.input<typeof customerReservationSchema>;
export type StaffReservationInput = z.input<typeof staffReservationSchema>;
export type ReservationQuery = z.input<typeof reservationQuerySchema>;
