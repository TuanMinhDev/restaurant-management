import { ROLES } from '@restaurant/shared';
import type { DbClient } from '../../src/config/database';
import { hashPassword } from '../../src/lib/password';
import { findMenuPhotoUrl } from '../photos/menu-photos';
import { menuData, optionGroups } from './menu-data';

const branches = [
  {
    code: 'Q1',
    name: 'Chi nhánh Quận 1',
    address: '25 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    phone: '0900000101',
    deliveryFee: 15000,
    minDeliverySubtotal: 30000,
    freeDeliverySubtotal: 200000,
    deliveryArea: 'Quận 1, Quận 3, Quận 4',
  },
  {
    code: 'TD',
    name: 'Chi nhánh Thủ Đức',
    address: '120 Võ Văn Ngân, Thủ Đức, TP. Hồ Chí Minh',
    phone: '0900000102',
    deliveryFee: 20000,
    minDeliverySubtotal: 50000,
    freeDeliverySubtotal: 250000,
    deliveryArea: 'Thủ Đức',
  },
];

const accounts = [
  { phone: '0900000001', fullName: 'Admin hệ thống', role: ROLES.ADMIN, branchCode: null },
  { phone: '0900000002', fullName: 'Quản lý Quận 1', role: ROLES.MANAGER, branchCode: 'Q1' },
  { phone: '0900000003', fullName: 'Nhân viên Quận 1', role: ROLES.STAFF, branchCode: 'Q1' },
  { phone: '0900000004', fullName: 'Pha chế Quận 1', role: ROLES.KITCHEN, branchCode: 'Q1' },
  { phone: '0900000005', fullName: 'Khách dùng thử', role: ROLES.CUSTOMER, branchCode: null },
];

async function seedMenu(db: DbClient) {
  for (const [categoryIndex, { name, products }] of menuData.entries()) {
    const category = await db.category.create({
      data: { name, sortOrder: categoryIndex, isDrink: !name.startsWith('Bánh') },
    });
    for (const [productIndex, { groups = [], ...product }] of products.entries()) {
      await db.product.create({
        data: {
          ...product,
          imageUrl: findMenuPhotoUrl(product.name),
          categoryId: category.id,
          sortOrder: productIndex,
          optionGroups: {
            create: groups.map((key, sortOrder) => ({
              ...optionGroups[key],
              sortOrder,
              options: { create: optionGroups[key].options.map((option, index) => ({ ...option, sortOrder: index })) },
            })),
          },
        },
      });
    }
  }
}

export async function seedDemo(db: DbClient, password: string) {
  if (await db.user.count()) return false;
  const passwordHash = await hashPassword(password);
  await db.branch.createMany({
    data: branches.map((branch) => ({ ...branch, openTime: '06:00', closeTime: '23:00' })),
  });
  for (const { role, branchCode, ...account } of accounts) {
    await db.user.create({
      data: {
        ...account,
        passwordHash,
        roles: { create: { role: { connect: { code: role } } } },
        ...(branchCode && { branches: { create: { branch: { connect: { code: branchCode } } } } }),
      },
    });
  }
  await seedMenu(db);
  return true;
}
