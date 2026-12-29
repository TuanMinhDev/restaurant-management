import type { DbClient } from '../../config/database';
import { conflict } from '../../lib/app-error';

export interface PayrollKey {
  branchId: number;
  month: string;
}

export async function assertPayrollEditable(db: DbClient, { branchId, month }: PayrollKey) {
  const rows = await db.$queryRaw<{ status: string }[]>`
    SELECT status FROM payrolls WHERE branch_id = ${branchId} AND month = ${month} FOR UPDATE`;
  if (rows[0] && rows[0].status !== 'DRAFT') {
    throw conflict(`Bảng lương tháng ${month} đã gửi duyệt, không đổi được nữa`, 'PAYROLL_LOCKED');
  }
}
