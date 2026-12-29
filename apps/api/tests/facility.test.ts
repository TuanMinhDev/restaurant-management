import type { AssetDetail, FinanceReport, Incident, SalesReport, Task, WorkforceReport } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { sendDueReminders } from '../src/modules/reminders/reminder.service';
import {
  type Agent,
  PHONES,
  cookAll,
  expectError,
  getBranchId,
  getOrder,
  loginAs,
  placeOrder,
  setStatus,
} from './helpers/client';
import {
  TUESDAY,
  WEEK,
  addWorkedShift,
  createSchedule,
  getUserId,
  recordAttendance,
  setStoreTime,
} from './helpers/workforce';

describe('công việc, sự cố, thiết bị, chi phí và báo cáo', () => {
  let admin: Agent;
  let manager: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let branchId: number;
  let assetId: number;

  beforeAll(async () => {
    [admin, manager, staff, kitchen, customer] = (await Promise.all(
      [PHONES.admin, PHONES.manager, PHONES.staff, PHONES.kitchen, PHONES.customer].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
    assetId = (await prisma.asset.findUniqueOrThrow({ where: { code: 'TU-MAT-01' } })).id;
  });

  it('giao việc, người được giao làm xong thì người giao được báo, quá hạn thì nhắc', async () => {
    const task = {
      branchId,
      title: 'Lau quạt trần tầng trệt',
      description: null,
      priority: 'HIGH',
      assigneeId: await getUserId(PHONES.staff),
      dueAt: '2026-12-26T07:00:00.000Z',
    };
    expectError(await staff.post('/api/tasks').send(task), 403, 'FORBIDDEN');
    expectError(
      await manager.post('/api/tasks').send({ ...task, assigneeId: await getUserId(PHONES.customer) }),
      422,
      'VALIDATION_ERROR',
    );
    const { body } = await manager.post('/api/tasks').send(task).expect(201);
    setStoreTime('2026-12-26', '14:30');
    await sendDueReminders();
    const overdue = await prisma.notification.count({ where: { title: 'Công việc quá hạn' } });
    expect(overdue).toBe(2);
    const { body: mine } = await staff.get('/api/tasks?scope=mine').expect(200);
    expect((mine.items as Task[])[0]).toMatchObject({ id: body.id, isOverdue: true });
    const setTask = (agent: Agent, status: string) =>
      agent.post(`/api/tasks/${body.id}/status`).send({ status, note: null });
    expectError(await setTask(kitchen, 'DONE'), 404, 'NOT_FOUND');
    expectError(await setTask(staff, 'CANCELLED'), 403, 'FORBIDDEN');
    await setTask(staff, 'DONE').expect(204);
    expectError(await setTask(staff, 'TODO'), 403, 'FORBIDDEN');
    expect(await prisma.notification.count({ where: { title: 'Công việc đã xong' } })).toBe(1);
    expectError(await staff.get('/api/tasks?scope=managed'), 403, 'FORBIDDEN');
  });

  it('pha chế báo sự cố thiết bị thì thiết bị chuyển sang hỏng, sửa xong ghi nhận chi phí', async () => {
    const incident = {
      branchId,
      assetId,
      kind: 'EQUIPMENT',
      severity: 'CRITICAL',
      title: 'Tủ mát không lạnh',
      description: 'Nhiệt độ lên 15 độ',
      occurredAt: '2026-12-26T06:00:00.000Z',
    };
    const { body } = await kitchen.post('/api/incidents').send(incident).expect(201);
    expect((await prisma.asset.findUniqueOrThrow({ where: { id: assetId } })).status).toBe('BROKEN');
    const { body: visible } = await kitchen.get('/api/incidents').expect(200);
    expect((visible.items as Incident[]).map(({ id }) => id)).toEqual([body.id]);
    expectError(
      await kitchen.post(`/api/incidents/${body.id}/resolve`).send({ resolution: 'Tự hết' }),
      404,
      'NOT_FOUND',
    );
    await manager
      .post(`/api/assets/${assetId}/maintenances`)
      .send({
        kind: 'PERIODIC',
        performedOn: '2026-12-26',
        vendor: 'Điện lạnh Minh',
        cost: 850_000,
        method: 'CASH',
        note: 'Nạp gas, vệ sinh dàn',
      })
      .expect(204);
    const asset: AssetDetail = (await manager.get(`/api/assets/${assetId}`).expect(200)).body;
    expect(asset).toMatchObject({ status: 'ACTIVE', nextMaintenanceOn: '2027-03-26', maintenanceCost: 850_000 });
    await manager.post(`/api/incidents/${body.id}/resolve`).send({ resolution: 'Đã nạp gas' }).expect(204);
    expectError(
      await manager.post(`/api/incidents/${body.id}/resolve`).send({ resolution: 'Đã nạp gas' }),
      409,
      'CONFLICT',
    );
  });

  it('quản lý không tự duyệt chi phí của mình, chỉ khoản đã duyệt vào báo cáo', async () => {
    const pending = await prisma.expense.findFirstOrThrow({ where: { category: 'MAINTENANCE' } });
    const review = (agent: Agent, id: number, isApproved = true) =>
      agent.post(`/api/expenses/${id}/review`).send({ isApproved, note: isApproved ? null : 'Không hợp lệ' });
    expectError(await review(manager, pending.id), 403, 'FORBIDDEN');
    await review(admin, pending.id).expect(204);
    expectError(await review(admin, pending.id), 409, 'CONFLICT');
    const { body } = await manager
      .post('/api/expenses')
      .send({
        branchId,
        category: 'RENT',
        amount: 30_000_000,
        spentOn: '2026-12-05',
        description: 'Tiền nhà tháng 12',
        vendor: null,
        method: 'BANK_TRANSFER',
      })
      .expect(201);
    await manager.post(`/api/expenses/${body.id}/cancel`).expect(204);
    expectError(await review(admin, body.id), 409, 'CONFLICT');
  });

  it('báo cáo bán hàng và lãi lỗ khớp với đơn, nguyên liệu và chi phí', async () => {
    const id = await placeOrder(customer, branchId);
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    await cookAll(kitchen, await getOrder(staff, id));
    await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH', reference: null }).expect(204);
    for (const status of ['PACKING', 'READY', 'COMPLETED']) await setStatus(staff, id, status).expect(204);
    const cancelled = await placeOrder(customer, branchId);
    await customer.post(`/api/orders/${cancelled}/cancel`).send({ reason: 'Đổi ý' }).expect(204);
    const { total } = await getOrder(staff, id);

    const range = `branchId=${branchId}&from=2026-12-20&to=2026-12-26`;
    const sales: SalesReport = (await manager.get(`/api/reports/sales?${range}`).expect(200)).body;
    expect(sales.summary).toMatchObject({ revenue: total, orders: 1, cancelledOrders: 1, cancelRate: 0.5 });
    expect(sales.daily).toHaveLength(7);
    expect(sales.hourly.reduce((sum, row) => sum + row.revenue, 0)).toBe(total);
    expect(sales.products.reduce((sum, row) => sum + row.revenue, 0)).toBe(total);
    expect(sales.byStaff).toEqual([{ staffName: 'Khách tự đặt', orders: 1, revenue: total }]);

    const cost = (await prisma.orderItem.aggregate({ where: { orderId: id }, _sum: { ingredientCost: true } }))._sum
      .ingredientCost!;
    expect(cost).toBeGreaterThan(0);
    const finance: FinanceReport = (await manager.get('/api/reports/finance?month=2026-12').expect(200)).body;
    expect(finance.current).toMatchObject({
      revenue: total,
      ingredientCost: cost,
      expenses: 850_000,
      netProfit: total - cost - 850_000,
    });
    expect(finance.missingPayrolls).toEqual(['Chi nhánh Quận 1']);
    expectError(await staff.get(`/api/reports/sales?${range}`), 403, 'FORBIDDEN');
    expectError(await manager.get('/api/reports/finance?month=2026-12&branchId=999'), 403, 'FORBIDDEN');

    const { body: customers } = await manager.get(`/api/reports/customers?${range}`).expect(200);
    expect(customers).toMatchObject({ newCustomers: 1, buyingCustomers: 1, returningCustomers: 0, guestOrders: 0 });
  });

  it('báo cáo nhân sự tính giờ làm, tỷ lệ đi làm và người vắng', async () => {
    await createSchedule(manager, branchId);
    const worked = await addWorkedShift(manager, branchId, WEEK, PHONES.staff, 'Phục vụ');
    await addWorkedShift(manager, branchId, TUESDAY, PHONES.staff, 'Phục vụ');
    await prisma.schedule.updateMany({ data: { status: 'PUBLISHED' } });
    await recordAttendance(worked);
    setStoreTime(TUESDAY, '18:00');
    const report: WorkforceReport = (await manager.get('/api/reports/workforce?month=2026-12').expect(200)).body;
    expect(report).toMatchObject({ workedMinutes: 450, attendanceRate: 0.5, punctualRate: 1 });
    expect(report.employees[0]).toMatchObject({ shifts: 2, missingCount: 1, lateCount: 0 });
  });
});
