import { SIGNALS, type SyncState } from '@restaurant/shared';
import supertest from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { runDueReminders } from '../src/modules/reminders/reminder.job';
import { type Agent, PHONES, app, getBranchId, loginAs, placeOrder, setStatus } from './helpers/client';

const read = async (agent: Pick<Agent, 'get'>): Promise<SyncState> => (await agent.get('/api/sync').expect(200)).body;

describe('báo thay đổi qua database', () => {
  let admin: Agent;
  let staff: Agent;
  let customer: Agent;
  let branchId: number;

  beforeAll(async () => {
    [admin, staff, customer] = await Promise.all([
      loginAs(PHONES.admin),
      loginAs(PHONES.staff),
      loginAs(PHONES.customer),
    ]);
    branchId = await getBranchId('Q1');
  });

  it('báo đơn mới cho nhân viên chi nhánh, quản trị và báo trạng thái cho đúng khách', async () => {
    const orderId = await placeOrder(customer, branchId);
    const scope = `${SIGNALS.BRANCH_ORDERS}:${branchId}`;
    const [beforeStaff, beforeAdmin, beforeCustomer] = await Promise.all([read(staff), read(admin), read(customer)]);
    await setStatus(staff, orderId, 'CONFIRMED').expect(204);
    const [afterStaff, afterAdmin, afterCustomer] = await Promise.all([read(staff), read(admin), read(customer)]);
    const own = `${SIGNALS.CUSTOMER_ORDERS}:${afterCustomer.userId}`;
    const inbox = `${SIGNALS.INBOX}:${afterCustomer.userId}`;

    expect(afterStaff.versions[scope]).toBe(beforeStaff.versions[scope]! + 1);
    expect(afterAdmin.versions[scope]).toBe(beforeAdmin.versions[scope]! + 1);
    expect(afterCustomer.versions[own]).toBe(beforeCustomer.versions[own]! + 1);
    expect(afterCustomer.versions[inbox]).toBe((beforeCustomer.versions[inbox] ?? 0) + 1);
    expect(afterCustomer.versions).not.toHaveProperty(scope);
  });

  it('khách chưa đăng nhập chỉ thấy tín hiệu thực đơn', async () => {
    await prisma.changeSignal.upsert({
      where: { scope: SIGNALS.MENU },
      create: { scope: SIGNALS.MENU, version: 1 },
      update: {},
    });
    const state = await read(supertest(app));

    expect(state.userId).toBeNull();
    expect(Object.keys(state.versions)).toEqual([SIGNALS.MENU]);
  });

  it('khóa tài khoản thì lần hỏi sau không còn là người dùng đó', async () => {
    const { userId } = await read(staff);
    await admin.put(`/api/users/${userId}/status`).send({ status: 'LOCKED' }).expect(204);

    expect((await read(staff)).userId).toBeNull();
  });

  it('nhiều yêu cầu cùng lúc vẫn ghi đúng một lượt nhắc của phút hiện tại', async () => {
    await Promise.all(Array.from({ length: 5 }, () => runDueReminders()));
    const slot = await prisma.changeSignal.findUniqueOrThrow({ where: { scope: 'reminders' } });

    expect(Math.floor(Date.now() / 60_000) - slot.version).toBeLessThanOrEqual(1);
  });
});
