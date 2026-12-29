import { addDays, getStoreDate } from '@restaurant/shared';
import { prisma } from '../../src/config/database';
import { isProduction } from '../../src/config/env';
import { createRandom } from './random';
import { createSalesHistory } from './sales';
import { createAttendanceHistory } from './workforce';

const BRANCH_CODE = 'Q1';
const SALES_DAYS = 42;
const ATTENDANCE_WEEKS = 8;

const expenses = [
  { category: 'RENT', amount: 35_000_000, description: 'Tiền thuê mặt bằng', day: '05' },
  { category: 'UTILITIES', amount: 8_400_000, description: 'Điện, nước, internet', day: '10' },
  { category: 'MARKETING', amount: 3_000_000, description: 'Chạy quảng cáo Facebook', day: '12' },
] as const;

async function main() {
  if (isProduction) throw new Error('Không tạo lịch sử mẫu trên môi trường thật');
  if (await prisma.order.count({ where: { code: { startsWith: 'LS' } } })) {
    console.log('Đã có lịch sử mẫu, bỏ qua');
    return;
  }
  const branch = await prisma.branch.findUniqueOrThrow({ where: { code: BRANCH_CODE } });
  const users = await prisma.user.findMany({ where: { phone: { startsWith: '090000000' } } });
  const positions = await prisma.position.findMany();
  const getUser = (digit: number) => users.find(({ phone }) => phone === `090000000${digit}`)!.id;
  const getPosition = (name: string) => positions.find((position) => position.name === name)!.id;
  const random = createRandom(20_261_227);
  const [managerId, staffId, baristaId, cashierId] = [getUser(2), getUser(3), getUser(4), getUser(6)];
  const orders = await createSalesHistory(prisma, random, {
    branch,
    staff: { cashiers: [cashierId, staffId], baristaId },
    days: SALES_DAYS,
  });
  console.log(`Đã tạo ${orders} đơn trong ${SALES_DAYS} ngày`);
  const shifts = await createAttendanceHistory(prisma, random, {
    branchId: branch.id,
    weeks: ATTENDANCE_WEEKS,
    members: [
      { userId: managerId, positionId: getPosition('Quản lý ca'), templateIndex: 0 },
      { userId: baristaId, positionId: getPosition('Pha chế'), templateIndex: 0 },
      { userId: cashierId, positionId: getPosition('Thu ngân'), templateIndex: 0 },
      { userId: staffId, positionId: getPosition('Phục vụ'), templateIndex: 1 },
    ],
  });
  console.log(`Đã tạo ${shifts} lượt chấm công`);
  const today = getStoreDate();
  const months = [addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 7), today.slice(0, 7)];
  await prisma.expense.createMany({
    data: months
      .flatMap((month) => expenses.map(({ day, ...expense }) => ({ ...expense, spentOn: `${month}-${day}` })))
      .filter(({ spentOn }) => spentOn <= today)
      .map((expense) => ({
        ...expense,
        branchId: branch.id,
        method: 'BANK_TRANSFER' as const,
        status: 'APPROVED' as const,
        createdById: managerId,
        reviewedById: getUser(1),
      })),
  });
  console.log('Đã tạo chi phí hằng tháng');
}

main().finally(() => prisma.$disconnect());
