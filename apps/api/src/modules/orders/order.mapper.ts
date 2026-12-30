import type { OrderDetail, OrderSummary } from '@restaurant/shared';
import type { Prisma } from '../../generated/prisma/client';

const PREVIEW_IMAGE_LIMIT = 3;
const tableSelect = { select: { table: { select: { name: true } } } } as const;

export const orderSummaryInclude = {
  branch: true,
  items: {
    select: { productName: true, quantity: true, product: { select: { imageUrl: true } } },
    orderBy: { id: 'asc' },
  },
  diningSession: tableSelect,
} satisfies Prisma.OrderInclude;

export const orderDetailInclude = {
  branch: true,
  items: { include: { options: true, product: { select: { imageUrl: true } } }, orderBy: { id: 'asc' } },
  statusLogs: { include: { changedBy: { select: { fullName: true } } }, orderBy: { id: 'asc' } },
  payments: { orderBy: { id: 'asc' } },
  diningSession: tableSelect,
  redemption: { select: { voucher: { select: { code: true } } } },
  review: { select: { id: true } },
} satisfies Prisma.OrderInclude;

type SummaryRecord = Prisma.OrderGetPayload<{ include: typeof orderSummaryInclude }>;
type DetailRecord = Prisma.OrderGetPayload<{ include: typeof orderDetailInclude }>;

export const toOrderSummary = (order: SummaryRecord): OrderSummary => ({
  id: order.id,
  code: order.code,
  queueNumber: order.queueNumber,
  isTakeaway: order.isTakeaway,
  type: order.type,
  deliveryPartner: order.deliveryPartner,
  status: order.status,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  customerName: order.customerName,
  customerPhone: order.customerPhone,
  tableName: order.diningSession?.table.name ?? null,
  total: order.total,
  itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  imageUrls: [...new Set(order.items.flatMap(({ product }) => product.imageUrl ?? []))].slice(0, PREVIEW_IMAGE_LIMIT),
  itemsPreview: order.items.map((item) => `${item.quantity} ${item.productName}`).join(', '),
  branch: { id: order.branch.id, name: order.branch.name },
  createdAt: order.createdAt.toISOString(),
});

function toBankAccount({ bankName, bankAccountNumber, bankAccountName }: DetailRecord['branch']) {
  if (!bankName || !bankAccountNumber || !bankAccountName) return null;
  return { bankName, accountNumber: bankAccountNumber, accountName: bankAccountName };
}

export const toOrderDetail = (order: DetailRecord, showStaffNames: boolean): OrderDetail => ({
  ...toOrderSummary(order),
  deliveryAddress: order.deliveryAddress,
  note: order.note,
  subtotal: order.subtotal,
  deliveryFee: order.deliveryFee,
  discountAmount: order.discountAmount,
  voucherCode: order.redemption?.voucher.code ?? null,
  pointsUsed: order.pointsUsed,
  hasReview: Boolean(order.review),
  cancelReason: order.cancelReason,
  bankAccount: toBankAccount(order.branch),
  items: order.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
    note: item.note,
    kitchenStatus: item.kitchenStatus,
    options: item.options.map(({ groupName, optionName, extraPrice }) => ({ groupName, optionName, extraPrice })),
  })),
  history: order.statusLogs.map((log) => ({
    id: log.id,
    fromStatus: log.fromStatus,
    toStatus: log.toStatus,
    note: log.note,
    changedBy: showStaffNames ? log.changedBy.fullName : null,
    createdAt: log.createdAt.toISOString(),
  })),
  payments: order.payments.map(({ id, kind, method, amount, reference, reason, createdAt }) => ({
    id,
    kind,
    method,
    amount,
    reference,
    reason,
    createdAt: createdAt.toISOString(),
  })),
});
