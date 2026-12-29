import {
  type ManagedVoucher,
  type Voucher,
  getLoyaltyTier,
  getStoreDate,
  hasTier,
  type voucherQuerySchema,
  type voucherSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { ensureBirthdayGift } from './gift.service';
import { getYearlySpend } from './loyalty.service';

type VoucherInput = z.output<typeof voucherSchema>;

export const voucherInclude = {
  branch: { select: { id: true, name: true } },
  customer: personSelect,
  redemptions: { where: { releasedAt: null }, select: { amount: true, customerId: true } },
} satisfies Prisma.VoucherInclude;

type VoucherRecord = Prisma.VoucherGetPayload<{ include: typeof voucherInclude }>;

const toVoucher = (voucher: VoucherRecord): Voucher => ({
  id: voucher.id,
  code: voucher.code,
  name: voucher.name,
  kind: voucher.kind,
  value: voucher.value,
  maxDiscount: voucher.maxDiscount,
  minSubtotal: voucher.minSubtotal,
  branch: voucher.branch,
  orderType: voucher.orderType,
  minTier: voucher.minTier,
  isFirstOrder: voucher.isFirstOrder,
  startsOn: voucher.startsOn,
  endsOn: voucher.endsOn,
  perCustomerLimit: voucher.perCustomerLimit,
});

export const toManagedVoucher = (voucher: VoucherRecord): ManagedVoucher => ({
  ...toVoucher(voucher),
  customer: voucher.customer && toPerson(voucher.customer),
  isPublic: voucher.isPublic,
  isActive: voucher.isActive,
  usageLimit: voucher.usageLimit,
  usedCount: voucher.usedCount,
  discountTotal: voucher.redemptions.reduce((sum, { amount }) => sum + amount, 0),
});

export async function listVouchers(query: z.output<typeof voucherQuerySchema>) {
  const where: Prisma.VoucherWhereInput = query.search
    ? { OR: [{ code: { contains: query.search } }, { name: { contains: query.search } }] }
    : {};
  const [vouchers, total] = await Promise.all([
    prisma.voucher.findMany({ where, include: voucherInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.voucher.count({ where }),
  ]);
  return toPaginated(vouchers.map(toManagedVoucher), total, query);
}

export async function listMyVouchers(auth: AuthContext): Promise<Voucher[]> {
  await ensureBirthdayGift(auth.userId);
  const today = getStoreDate();
  const [vouchers, spend, orderCount] = await Promise.all([
    prisma.voucher.findMany({
      where: {
        isActive: true,
        startsOn: { lte: today },
        endsOn: { gte: today },
        OR: [{ customerId: auth.userId }, { customerId: null, isPublic: true }],
      },
      include: voucherInclude,
      orderBy: { endsOn: 'asc' },
    }),
    getYearlySpend(prisma, auth.userId),
    prisma.order.count({ where: { customerId: auth.userId, status: { not: 'CANCELLED' } } }),
  ]);
  const tier = getLoyaltyTier(spend);
  return vouchers
    .filter(
      ({ usageLimit, usedCount, minTier, isFirstOrder, perCustomerLimit, redemptions }) =>
        (usageLimit === null || usedCount < usageLimit) &&
        hasTier(tier, minTier) &&
        (!isFirstOrder || orderCount === 0) &&
        redemptions.filter(({ customerId }) => customerId === auth.userId).length < perCustomerLimit,
    )
    .map(toVoucher);
}

const rethrowDuplicate = (error: unknown): never => {
  if (isUniqueViolation(error)) throw invalidField('code', 'Mã voucher đã tồn tại');
  throw error;
};

export async function createVoucher(auth: AuthContext, input: VoucherInput) {
  return prisma
    .$transaction(async (tx) => {
      const voucher = await tx.voucher.create({ data: { ...input, createdById: auth.userId } });
      await recordAudit(tx, auth, { action: 'voucher.create', entity: 'voucher', entityId: voucher.id, after: input });
      return { id: voucher.id };
    })
    .catch(rethrowDuplicate);
}

export async function updateVoucher(auth: AuthContext, id: number, input: VoucherInput) {
  await prisma
    .$transaction(async (tx) => {
      const before = await tx.voucher.findUnique({ where: { id } });
      if (!before) throw notFound('Không tìm thấy voucher');
      await tx.voucher.update({ where: { id }, data: input });
      await recordAudit(tx, auth, { action: 'voucher.update', entity: 'voucher', entityId: id, before, after: input });
    })
    .catch(rethrowDuplicate);
}
