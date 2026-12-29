import { randomInt } from 'node:crypto';
import {
  type CreatedOrder,
  PERMISSIONS,
  calculateOrderTotal,
  type checkoutSchema,
  type counterOrderSchema,
  formatCurrency,
  getDeliveryFee,
  getStoreDate,
  type tableOrderSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Branch, Order, Prisma } from '../../generated/prisma/client';
import { badRequest, conflict } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, assertPermission } from '../../lib/auth-context';
import { isUniqueViolation, isUniqueViolationOn } from '../../lib/prisma-error';
import { getActiveBranch, isBranchOpen } from '../branches/branch.service';
import { findCustomerByPhone } from '../customers/customer.lookup';
import { getDiningSession, lockOpenDiningSession } from '../dining/dining-session.repository';
import { chargeOrder } from '../payments/payment.service';
import { type BenefitRequest, applyBenefits, lockBenefits, resolveBenefits } from '../promotions/benefit.service';
import { notifyOrderStatus, publishOrder } from './order.events';
import { priceItems } from './order.pricing';
import { takeQueueNumber } from './queue.service';

type CheckoutInput = z.output<typeof checkoutSchema>;
type CounterOrderInput = z.output<typeof counterOrderSchema>;
type TableOrderInput = z.output<typeof tableOrderSchema>;
type OrderItems = z.output<typeof checkoutSchema>['items'];
type OrderData = Omit<
  Prisma.OrderUncheckedCreateInput,
  'code' | 'queueNumber' | 'subtotal' | 'deliveryFee' | 'total' | 'items' | 'statusLogs'
>;

const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 5;
const MAX_CODE_ATTEMPTS = 5;
const GUEST_NAME = 'Khách tại quầy';

function generateOrderCode() {
  const day = getStoreDate().slice(2).replaceAll('-', '');
  const suffix = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
  return `${day}-${suffix}`;
}

interface CreateOrderOptions {
  data: OrderData;
  items: OrderItems;
  expectedTotal: number;
  benefits?: BenefitRequest;
  deliveryBranch?: Branch;
  beforeCreate?: (tx: Prisma.TransactionClient) => Promise<void>;
  afterCreate?: (tx: Prisma.TransactionClient, order: Order) => Promise<Order>;
}

const NO_BENEFITS: BenefitRequest = { voucherCode: null, pointsUsed: 0 };

function quoteDelivery(branch: Branch, subtotal: number) {
  if (subtotal < branch.minDeliverySubtotal) {
    throw conflict(`Đơn giao tối thiểu ${formatCurrency(branch.minDeliverySubtotal)}`, 'DELIVERY_MINIMUM');
  }
  return getDeliveryFee(branch, subtotal);
}

async function persistOrder({
  data,
  items,
  expectedTotal,
  benefits = NO_BENEFITS,
  deliveryBranch,
  beforeCreate,
  afterCreate,
}: CreateOrderOptions) {
  const { branchId, type, createdById, customerId = null } = data;
  return prisma.$transaction(async (tx) => {
    await beforeCreate?.(tx);
    await lockBenefits(tx, benefits, customerId);
    const pricedItems = await priceItems(tx, branchId, items);
    const subtotal = pricedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = deliveryBranch ? quoteDelivery(deliveryBranch, subtotal) : 0;
    const { voucher, discountAmount, pointsUsed } = await resolveBenefits(tx, benefits, {
      branchId,
      type,
      customerId,
      subtotal,
      deliveryFee,
    });
    const total = calculateOrderTotal({ subtotal, deliveryFee, discountAmount, pointsUsed });
    if (total !== expectedTotal) throw conflict('Giá món vừa thay đổi, hãy kiểm tra lại đơn', 'PRICE_CHANGED');

    const created = await tx.order.create({
      data: {
        ...data,
        code: generateOrderCode(),
        queueNumber: await takeQueueNumber(tx, branchId),
        subtotal,
        deliveryFee,
        discountAmount,
        pointsUsed,
        total,
        items: { create: pricedItems },
        statusLogs: { create: { toStatus: data.status ?? 'PENDING', changedById: createdById } },
      },
    });
    await applyBenefits(tx, created, voucher);
    const order = afterCreate ? await afterCreate(tx, created) : created;
    return { order, recipients: await notifyOrderStatus(tx, order, createdById) };
  });
}

const toCreatedOrder = ({ id, code, queueNumber }: Order): CreatedOrder => ({ id, code, queueNumber });

async function findExistingOrder(clientRequestId: string, createdById: number): Promise<Order | null> {
  const order = await prisma.order.findUnique({ where: { clientRequestId } });
  if (order && order.createdById !== createdById) throw badRequest('Yêu cầu đặt đơn không hợp lệ');
  return order;
}

async function createOrder(options: CreateOrderOptions) {
  const { clientRequestId, createdById } = options.data;
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { order, recipients } = await persistOrder(options);
      await publishOrder(order, recipients);
      return toCreatedOrder(order);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const existing = await findExistingOrder(clientRequestId, createdById);
      if (existing) return toCreatedOrder(existing);
      if (!isUniqueViolationOn(error, 'code') || attempt >= MAX_CODE_ATTEMPTS) throw error;
    }
  }
}

export async function checkout(auth: AuthContext, input: CheckoutInput) {
  const existing = await findExistingOrder(input.clientRequestId, auth.userId);
  if (existing) return toCreatedOrder(existing);

  const branch = await getActiveBranch(prisma, input.branchId);
  if (!branch.isAcceptingOrders) throw conflict('Chi nhánh đang tạm ngừng nhận đơn', 'BRANCH_CLOSED');
  if (!isBranchOpen(branch)) {
    throw conflict(`Chi nhánh mở cửa từ ${branch.openTime} đến ${branch.closeTime}`, 'BRANCH_CLOSED');
  }
  const { items, expectedTotal, voucherCode, pointsUsed, ...data } = input;
  const isDelivery = input.type === 'DELIVERY';
  return createOrder({
    data: {
      ...data,
      deliveryAddress: isDelivery ? input.deliveryAddress : null,
      isTakeaway: true,
      customerId: auth.userId,
      createdById: auth.userId,
      status: 'PENDING',
    },
    items,
    expectedTotal,
    benefits: { voucherCode, pointsUsed },
    deliveryBranch: isDelivery ? branch : undefined,
  });
}

export async function createCounterOrder(auth: AuthContext, input: CounterOrderInput) {
  assertBranchAccess(auth, input.branchId);
  if (input.isPaid) assertPermission(auth, PERMISSIONS.PAYMENT_CONFIRM);
  const existing = await findExistingOrder(input.clientRequestId, auth.userId);
  if (existing) return toCreatedOrder(existing);

  const branch = await getActiveBranch(prisma, input.branchId);
  const {
    items,
    expectedTotal,
    customerName,
    voucherCode,
    pointsUsed,
    isPaid,
    deliveryAddress,
    deliveryPartner,
    ...data
  } = input;
  const isDelivery = input.type === 'DELIVERY';
  const customer = await findCustomerByPhone(prisma, input.customerPhone);
  return createOrder({
    data: {
      ...data,
      isTakeaway: isDelivery || input.isTakeaway,
      deliveryAddress: isDelivery ? deliveryAddress : null,
      deliveryPartner: isDelivery ? deliveryPartner : null,
      customerName: customerName ?? customer?.fullName ?? GUEST_NAME,
      customerId: customer?.id ?? null,
      createdById: auth.userId,
      status: 'CONFIRMED',
      confirmedAt: new Date(),
    },
    items,
    expectedTotal,
    benefits: { voucherCode, pointsUsed },
    deliveryBranch: isDelivery ? branch : undefined,
    afterCreate: isPaid
      ? (tx, order) => chargeOrder(tx, auth, order, { method: input.paymentMethod, reference: null })
      : undefined,
  });
}

export async function createTableOrder(auth: AuthContext, sessionId: number, input: TableOrderInput) {
  const existing = await findExistingOrder(input.clientRequestId, auth.userId);
  if (existing) return toCreatedOrder(existing);

  const session = await getDiningSession(auth, sessionId);
  const { items, expectedTotal, clientRequestId, note } = input;
  return createOrder({
    data: {
      clientRequestId,
      note,
      branchId: session.branchId,
      diningSessionId: sessionId,
      type: 'DINE_IN',
      paymentMethod: 'CASH',
      customerId: session.customerId,
      customerName: session.customer?.fullName ?? `Khách ${session.table.name}`,
      customerPhone: session.customer?.phone ?? null,
      createdById: auth.userId,
      status: 'CONFIRMED',
      confirmedAt: new Date(),
    },
    items,
    expectedTotal,
    beforeCreate: (tx) => lockOpenDiningSession(tx, sessionId),
  });
}
