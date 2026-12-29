import { randomInt } from 'node:crypto';
import { type VoucherKind, addDays, getStoreDate } from '@restaurant/shared';
import type { DbClient } from '../../config/database';

const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 8;

interface GiftVoucher {
  customerId: number;
  name: string;
  createdById: number;
  kind: VoucherKind;
  value: number;
  maxDiscount?: number;
  prefix: string;
  endsOn: string;
}

export function createGiftVoucher(db: DbClient, { prefix, name, ...voucher }: GiftVoucher) {
  const suffix = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
  return db.voucher.create({
    data: {
      ...voucher,
      code: `${prefix}${suffix}`,
      name: name.slice(0, 120),
      isPublic: false,
      usageLimit: 1,
      startsOn: getStoreDate(),
    },
  });
}

interface PersonalVoucher {
  customerId: number;
  amount: number;
  validDays: number;
  name: string;
  createdById: number;
}

export const createPersonalVoucher = (db: DbClient, { amount, validDays, ...voucher }: PersonalVoucher) =>
  createGiftVoucher(db, {
    ...voucher,
    kind: 'AMOUNT',
    value: amount,
    prefix: 'TANG',
    endsOn: addDays(getStoreDate(), validDays),
  });
