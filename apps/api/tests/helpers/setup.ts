import { afterAll, beforeAll, vi } from 'vitest';
import { seedAccess } from '../../prisma/seed/access';
import { seedDemo } from '../../prisma/seed/demo';
import { seedInventory } from '../../prisma/seed/inventory';
import { seedOperations } from '../../prisma/seed/operations';
import { seedPerformance } from '../../prisma/seed/performance';
import { seedWorkforce } from '../../prisma/seed/workforce';
import { prisma } from '../../src/config/database';
import { getOpenKey } from '../../src/modules/cashier/cash-session.repository';
import { DEMO_PASSWORD, PHONES, getBranchId } from './client';

async function clearDatabase() {
  const tables = await prisma.$queryRaw<{ name: string }[]>`
    SELECT TABLE_NAME AS name FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME NOT IN ('_prisma_migrations', 'positions')`;
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;
      for (const { name } of tables) await tx.$executeRawUnsafe(`DELETE FROM \`${name}\``);
      await tx.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;
    },
    { timeout: 20_000 },
  );
}

async function openCashSessions() {
  const branchId = await getBranchId('Q1');
  const { admin, manager, staff, cashier } = PHONES;
  const users = await prisma.user.findMany({ where: { phone: { in: [admin, manager, staff, cashier] } } });
  await prisma.cashSession.createMany({
    data: users.map(({ id }) => ({ branchId, cashierId: id, openingFloat: 0, openKey: getOpenKey(branchId, id) })),
  });
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T05:00:00Z'), shouldAdvanceTime: true });
  await clearDatabase();
  await seedAccess(prisma);
  await seedDemo(prisma, DEMO_PASSWORD);
  await seedWorkforce(prisma, DEMO_PASSWORD);
  await seedInventory(prisma, DEMO_PASSWORD);
  await seedPerformance(prisma);
  await seedOperations(prisma);
  await openCashSessions();
});

afterAll(async () => {
  vi.useRealTimers();
  await prisma.$disconnect();
});
