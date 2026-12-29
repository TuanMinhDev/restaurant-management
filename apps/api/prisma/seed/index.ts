import { prisma } from '../../src/config/database';
import { isProduction } from '../../src/config/env';
import { seedAccess } from './access';
import { seedDemo } from './demo';
import { seedInventory } from './inventory';
import { seedOperations } from './operations';
import { seedPerformance } from './performance';
import { seedWorkforce } from './workforce';

async function main() {
  await seedAccess(prisma);
  console.log('Đã tạo vai trò và quyền');
  if (isProduction) return;
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error('Thiếu SEED_PASSWORD trong apps/api/.env');
  const isSeeded = await seedDemo(prisma, password);
  console.log(isSeeded ? 'Đã tạo dữ liệu mẫu' : 'Đã có tài khoản, bỏ qua dữ liệu mẫu');
  if (await seedWorkforce(prisma, password)) console.log('Đã tạo nhân sự và mẫu ca');
  if (await seedInventory(prisma, password)) console.log('Đã tạo kho, công thức và nhà cung cấp');
  if (await seedPerformance(prisma)) console.log('Đã tạo mẫu KPI và mức lương');
  if (await seedOperations(prisma)) console.log('Đã tạo bàn, voucher và thiết bị');
}

main().finally(() => prisma.$disconnect());
