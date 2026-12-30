import { z } from 'zod';
import { DELIVERY_PARTNERS, ORDER_STATUSES, ORDER_TYPES, PAYMENT_METHODS, PAYMENT_STATUSES } from '../constants/orders';
import {
  addressSchema,
  dateSchema,
  idSchema,
  nameSchema,
  optionalText,
  paginationSchema,
  phoneSchema,
  reasonSchema,
} from './common';

export const orderItemSchema = z.object({
  productId: idSchema,
  quantity: z.number().int().min(1).max(50),
  optionIds: z.array(idSchema).max(50),
  note: optionalText(255),
});

const orderItemsSchema = z.array(orderItemSchema).min(1, 'Đơn chưa có món').max(50);

export const branchOfferSchema = z.object({ items: orderItemsSchema });

export const orderFields = {
  clientRequestId: z.uuid(),
  branchId: idSchema,
  items: orderItemsSchema,
  expectedTotal: z.number().int().min(0),
};

const benefitFields = { voucherCode: optionalText(30), pointsUsed: z.number().int().min(0).max(100_000).default(0) };

const paymentFields = { paymentMethod: z.enum(PAYMENT_METHODS), note: optionalText(500) };

const recipientFields = {
  ...paymentFields,
  type: z.enum(['PICKUP', 'DELIVERY']),
  customerName: nameSchema,
  customerPhone: phoneSchema,
  deliveryAddress: z.union([z.literal('').transform(() => null), addressSchema]).nullable(),
};

const hasDeliveryAddress = (order: { type: string; deliveryAddress: string | null }) =>
  order.type !== 'DELIVERY' || Boolean(order.deliveryAddress);

const deliveryAddressRule = { path: ['deliveryAddress'], message: 'Nhập địa chỉ giao hàng' };

export const checkoutFormSchema = z.object(recipientFields).refine(hasDeliveryAddress, deliveryAddressRule);

export const checkoutSchema = z
  .object({ ...orderFields, ...recipientFields, ...benefitFields })
  .refine(hasDeliveryAddress, deliveryAddressRule);

export const counterOrderSchema = z
  .object({
    ...orderFields,
    ...paymentFields,
    ...benefitFields,
    type: z.enum(['COUNTER', 'DELIVERY']).default('COUNTER'),
    deliveryPartner: z.enum(DELIVERY_PARTNERS).nullable().default(null),
    isTakeaway: z.boolean().default(false),
    isPaid: z.boolean().default(false),
    customerName: optionalText(120),
    customerPhone: z
      .union([z.literal('').transform(() => null), phoneSchema])
      .nullish()
      .transform((value) => value ?? null),
    deliveryAddress: z
      .union([z.literal('').transform(() => null), addressSchema])
      .nullish()
      .transform((value) => value ?? null),
  })
  .refine(hasDeliveryAddress, deliveryAddressRule)
  .refine((order) => order.type !== 'DELIVERY' || Boolean(order.customerPhone), {
    path: ['customerPhone'],
    message: 'Nhập số điện thoại người nhận',
  });

export const orderQueueSchema = z.object({ branchId: idSchema });

export const orderQuerySchema = paginationSchema.extend({
  branchId: idSchema.optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  type: z.enum(ORDER_TYPES).optional(),
  deliveryPartner: z.enum(DELIVERY_PARTNERS).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  search: z.string().trim().max(60).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});

export const updateOrderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const deliveryPartnerSchema = z.object({ partner: z.enum(DELIVERY_PARTNERS) });
export const confirmPaymentSchema = z.object({ method: z.enum(PAYMENT_METHODS), reference: optionalText(120) });
export const kitchenItemStatusSchema = z.object({ status: z.enum(['COOKING', 'DONE']) });
export const kitchenRemakeSchema = z.object({ reason: reasonSchema });

export type OrderItemInput = z.input<typeof orderItemSchema>;
export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CounterOrderInput = z.input<typeof counterOrderSchema>;
export type OrderQuery = z.input<typeof orderQuerySchema>;
export type ConfirmPaymentInput = z.input<typeof confirmPaymentSchema>;
