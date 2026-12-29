import type { Prisma } from '../../generated/prisma/client';
import { conflict } from '../../lib/app-error';

const getMonth = (date: string) => date.slice(0, 7);

export async function assertMonthOpen(tx: Prisma.TransactionClient, branchId: number, date: string) {
  const rows = await tx.$queryRaw<{ status: string }[]>`
    SELECT status FROM timesheets WHERE branch_id = ${branchId} AND month = ${getMonth(date)} FOR UPDATE`;
  if (rows[0]?.status === 'LOCKED') {
    throw conflict(`Bảng công tháng ${getMonth(date)} đã chốt, hãy mở lại trước khi sửa`, 'TIMESHEET_LOCKED');
  }
}
