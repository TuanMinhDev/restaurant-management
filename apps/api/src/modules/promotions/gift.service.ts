import {
  BIRTHDAY_GIFT,
  FREE_CUP_VALID_DAYS,
  FREE_CUP_VALUE,
  STAMPS_PER_FREE_CUP,
  addDays,
  getStoreDate,
} from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { Order } from '../../generated/prisma/client';
import { lockPoints } from './loyalty.service';
import { createGiftVoucher } from './personal-voucher';

const getMonthEnd = (date: string) => {
  const [year, month] = date.split('-').map(Number) as [number, number];
  return `${date.slice(0, 8)}${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`;
};

export async function ensureBirthdayGift(userId: number) {
  const today = getStoreDate();
  const profile = await prisma.customerProfile.findUnique({ where: { userId } });
  if (profile?.birthday?.slice(5, 7) !== today.slice(5, 7)) return;
  const year = Number(today.slice(0, 4));
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.customerProfile.updateMany({
      where: { userId, OR: [{ birthdayGiftYear: null }, { birthdayGiftYear: { lt: year } }] },
      data: { birthdayGiftYear: year },
    });
    if (count === 0) return;
    await createGiftVoucher(tx, {
      customerId: userId,
      createdById: userId,
      name: `Quà sinh nhật ${year}`,
      kind: 'PERCENT',
      value: BIRTHDAY_GIFT.percent,
      maxDiscount: BIRTHDAY_GIFT.maxDiscount,
      prefix: 'SN',
      endsOn: getMonthEnd(today),
    });
  });
}

async function countCups(tx: DbClient, orderId: number) {
  const { _sum } = await tx.orderItem.aggregate({
    where: { orderId, product: { category: { isDrink: true } } },
    _sum: { quantity: true },
  });
  return _sum.quantity ?? 0;
}

export async function grantOrderStamps(tx: DbClient, order: Order) {
  const userId = order.customerId;
  if (!userId || (await tx.stampEntry.findUnique({ where: { orderId: order.id } }))) return;
  const stamps = await countCups(tx, order.id);
  if (stamps === 0) return;
  await lockPoints(tx, userId);
  const profile = await tx.customerProfile.findUniqueOrThrow({ where: { userId } });
  const total = profile.stamps + stamps;
  await tx.customerProfile.update({ where: { userId }, data: { stamps: total % STAMPS_PER_FREE_CUP } });
  await tx.stampEntry.create({ data: { orderId: order.id, userId, stamps } });
  for (let gift = 0; gift < Math.floor(total / STAMPS_PER_FREE_CUP); gift += 1) {
    await createGiftVoucher(tx, {
      customerId: userId,
      createdById: userId,
      name: `Tặng 1 cốc khi mua đủ ${STAMPS_PER_FREE_CUP} cốc`,
      kind: 'AMOUNT',
      value: FREE_CUP_VALUE,
      prefix: 'COC',
      endsOn: addDays(getStoreDate(), FREE_CUP_VALID_DAYS),
    });
  }
}

export async function revokeOrderStamps(tx: DbClient, order: Order) {
  const entry = await tx.stampEntry.findUnique({ where: { orderId: order.id } });
  if (!entry || entry.revokedAt) return;
  await lockPoints(tx, entry.userId);
  const profile = await tx.customerProfile.findUniqueOrThrow({ where: { userId: entry.userId } });
  await tx.customerProfile.update({
    where: { userId: entry.userId },
    data: { stamps: Math.max(profile.stamps - entry.stamps, 0) },
  });
  await tx.stampEntry.update({ where: { orderId: order.id }, data: { revokedAt: new Date() } });
}
