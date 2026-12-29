import { addDays, getStoreDate } from '@restaurant/shared';
import type { DbClient } from '../../src/config/database';

const BRANCH_CODE = 'Q1';
const VOUCHER_DAYS = 180;

const areas = [
  {
    name: 'Tầng trệt',
    tables: [
      { name: 'T1', seats: 2 },
      { name: 'T2', seats: 2 },
      { name: 'T3', seats: 4 },
      { name: 'T4', seats: 4 },
      { name: 'T5', seats: 6 },
    ],
  },
  {
    name: 'Tầng lầu',
    tables: [
      { name: 'L1', seats: 4 },
      { name: 'L2', seats: 4 },
      { name: 'L3', seats: 8 },
      { name: 'L4', seats: 10 },
    ],
  },
];

const vouchers = [
  {
    code: 'CHAOBAN',
    name: 'Giảm 20% đơn đầu tiên',
    kind: 'PERCENT',
    value: 20,
    maxDiscount: 50000,
    isFirstOrder: true,
  },
  { code: 'GIAM30K', name: 'Giảm 30.000đ cho đơn từ 200.000đ', kind: 'AMOUNT', value: 30000, minSubtotal: 200000 },
  { code: 'FREESHIP', name: 'Miễn phí giao hàng', kind: 'FREE_SHIP', value: 0, minSubtotal: 80000 },
  { code: 'KHACHVANG', name: 'Khách hạng Vàng giảm 10%', kind: 'PERCENT', value: 10, minTier: 'GOLD' },
] as const;

const assets = [
  { code: 'TU-MAT-01', name: 'Tủ mát 4 cánh', groupName: 'Thiết bị lạnh', price: 32_000_000, days: 90, dueIn: 2 },
  { code: 'MAY-DA-01', name: 'Máy làm đá viên', groupName: 'Thiết bị lạnh', price: 28_000_000, days: 60, dueIn: 25 },
  { code: 'MAY-CF-01', name: 'Máy pha cà phê', groupName: 'Quầy pha chế', price: 65_000_000, days: 30, dueIn: 12 },
  { code: 'MAY-DAP-01', name: 'Máy dập nắp ly', groupName: 'Quầy pha chế', price: 6_500_000, days: 90, dueIn: 40 },
  { code: 'MAY-XAY-01', name: 'Máy xay sinh tố', groupName: 'Quầy pha chế', price: 4_800_000, days: 60, dueIn: 18 },
  {
    code: 'MAY-POS-01',
    name: 'Máy tính bán hàng',
    groupName: 'Quầy thu ngân',
    price: 11_000_000,
    days: null,
    dueIn: 0,
  },
];

export async function seedOperations(db: DbClient) {
  const [branch, admin] = await Promise.all([
    db.branch.findUnique({ where: { code: BRANCH_CODE } }),
    db.user.findUnique({ where: { phone: '0900000001' }, select: { id: true } }),
  ]);
  if (!branch || !admin || (await db.diningArea.count()) || (await db.voucher.count())) return false;
  const today = getStoreDate();
  for (const [sortOrder, { name, tables }] of areas.entries()) {
    await db.diningArea.create({
      data: {
        name,
        sortOrder,
        branchId: branch.id,
        tables: { create: tables.map((table) => ({ ...table, branchId: branch.id })) },
      },
    });
  }
  await db.voucher.createMany({
    data: vouchers.map((voucher) => ({
      ...voucher,
      startsOn: today,
      endsOn: addDays(today, VOUCHER_DAYS),
      createdById: admin.id,
    })),
  });
  await db.asset.createMany({
    data: assets.map(({ price, days, dueIn, ...asset }) => ({
      ...asset,
      branchId: branch.id,
      purchasePrice: price,
      maintenanceDays: days,
      nextMaintenanceOn: days ? addDays(today, dueIn) : null,
    })),
  });
  return true;
}
