import { randomInt } from 'node:crypto';
import { addDays, getStoreDate } from '@restaurant/shared';
import type { DbClient } from '../../config/database';

const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 8;

interface PersonalVoucher {
  customerId: number;
  amount: number;
  validDays: number;
  name: string;
  createdById: number;
}

export function createPersonalVoucher(
  db: DbClient,
  { customerId, amount, validDays, name, createdById }: PersonalVoucher,
) {
  const today = getStoreDate();
  const suffix = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
  return db.voucher.create({
    data: {
      code: `TANG${suffix}`,
      name: name.slice(0, 120),
      kind: 'AMOUNT',
      value: amount,
      customerId,
      createdById,
      isPublic: false,
      usageLimit: 1,
      startsOn: today,
      endsOn: addDays(today, validDays),
    },
  });
}
