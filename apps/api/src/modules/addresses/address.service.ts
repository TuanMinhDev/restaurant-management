import type { CustomerAddress, customerAddressSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { badRequest, notFound } from '../../lib/app-error';

const MAX_ADDRESSES = 20;

const addressSelect = {
  id: true,
  label: true,
  recipientName: true,
  phone: true,
  address: true,
  isDefault: true,
} as const;

type AddressInput = z.output<typeof customerAddressSchema>;

const clearDefault = (db: DbClient, userId: number) =>
  db.customerAddress.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });

export const listAddresses = (userId: number): Promise<CustomerAddress[]> =>
  prisma.customerAddress.findMany({
    where: { userId },
    select: addressSelect,
    orderBy: [{ isDefault: 'desc' }, { id: 'desc' }],
  });

export const createAddress = (userId: number, input: AddressInput) =>
  prisma.$transaction(async (tx) => {
    const count = await tx.customerAddress.count({ where: { userId } });
    if (count >= MAX_ADDRESSES) throw badRequest(`Lưu tối đa ${MAX_ADDRESSES} địa chỉ`);
    const isDefault = input.isDefault || count === 0;
    if (isDefault) await clearDefault(tx, userId);
    return tx.customerAddress.create({ data: { ...input, isDefault, userId }, select: addressSelect });
  });

export const updateAddress = (userId: number, id: number, input: AddressInput) =>
  prisma.$transaction(async (tx) => {
    if (!(await tx.customerAddress.count({ where: { id, userId } }))) throw notFound('Không tìm thấy địa chỉ');
    if (input.isDefault) await clearDefault(tx, userId);
    return tx.customerAddress.update({ where: { id }, data: input, select: addressSelect });
  });

export async function deleteAddress(userId: number, id: number) {
  const { count } = await prisma.customerAddress.deleteMany({ where: { id, userId } });
  if (!count) throw notFound('Không tìm thấy địa chỉ');
}
