import { randomUUID } from 'node:crypto';
import type { FloorArea, KitchenTicket, TableSession } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { sendDueReminders } from '../src/modules/reminders/reminder.service';
import {
  type Agent,
  PHONES,
  cookAll,
  expectError,
  findMenuItem,
  getBranchId,
  getOrder,
  loginAs,
} from './helpers/client';
import { getUserId, setStoreTime } from './helpers/workforce';

describe('bàn ăn và đặt bàn', () => {
  let manager: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let branchId: number;
  let tables: Record<string, number>;

  const getFloor = async (): Promise<FloorArea[]> =>
    (await staff.get(`/api/dining/floor?branchId=${branchId}`).expect(200)).body;
  const getSession = async (id: number): Promise<TableSession> =>
    (await staff.get(`/api/dining/sessions/${id}`).expect(200)).body;
  const openTable = (name: string, customerPhone: string | null = null) =>
    staff.post('/api/dining/sessions').send({ tableId: tables[name], guests: 2, customerPhone });

  async function orderAt(sessionId: number, productName: string, quantity: number) {
    const product = await findMenuItem(branchId, productName);
    const { body } = await staff
      .post(`/api/dining/sessions/${sessionId}/orders`)
      .send({
        clientRequestId: randomUUID(),
        items: [{ productId: product.id, quantity, optionIds: [], note: null }],
        expectedTotal: product.price * quantity,
        note: null,
      })
      .expect(201);
    return { id: body.id as number, total: product.price * quantity };
  }

  const pay = (sessionId: number, orderIds: number[], expectedTotal: number, voucherCode: string | null = null) =>
    staff
      .post(`/api/dining/sessions/${sessionId}/pay`)
      .send({ orderIds, method: 'CASH', reference: null, voucherCode, expectedTotal });

  beforeAll(async () => {
    [manager, staff, kitchen, customer] = (await Promise.all(
      [PHONES.manager, PHONES.staff, PHONES.kitchen, PHONES.customer].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
    const records = await prisma.diningTable.findMany({ where: { branchId } });
    tables = Object.fromEntries(records.map(({ id, name }) => [name, id]));
  });

  it('hai người mở cùng một bàn thì chỉ một người được', async () => {
    const results = await Promise.all([openTable('T1'), openTable('T1')]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    const visit = (await getFloor()).flatMap((area) => area.tables).find(({ name }) => name === 'T1')?.visit;
    expect(visit).toMatchObject({ guests: 2, orderCount: 0 });
    await staff.post(`/api/dining/sessions/${visit!.id}/close`).expect(204);
  });

  it('gọi món nhiều lượt, pha chế thấy tên bàn, trả riêng từng lượt rồi mới đóng bàn', async () => {
    const sessionId = (await openTable('T3', PHONES.customer).expect(201)).body.id;
    const first = await orderAt(sessionId, 'Nước ép cam tươi', 1);
    const second = await orderAt(sessionId, 'Bánh tiramisu', 2);
    const { body: tickets } = await kitchen.get(`/api/kitchen/tickets?branchId=${branchId}`).expect(200);
    expect((tickets as KitchenTicket[]).filter(({ tableName }) => tableName === 'T3')).toHaveLength(2);

    expectError(await pay(sessionId, [first.id], first.total + 1), 409, 'PRICE_CHANGED');
    const payments = await Promise.all([
      pay(sessionId, [first.id], first.total),
      pay(sessionId, [first.id], first.total),
    ]);
    expect(payments.map(({ status }) => status).sort()).toEqual([204, 409]);
    expect(await getSession(sessionId)).toMatchObject({ unpaidAmount: second.total, orderCount: 2 });

    const close = () => staff.post(`/api/dining/sessions/${sessionId}/close`);
    expectError(await close(), 409, 'PAYMENT_REQUIRED');
    await pay(sessionId, [second.id], second.total).expect(204);
    expectError(await close(), 409, 'STILL_COOKING');
    for (const { id } of [first, second]) await cookAll(kitchen, await getOrder(staff, id));
    await close().expect(204);
    expect((await getOrder(staff, first.id)).status).toBe('COMPLETED');
    const earned = await prisma.loyaltyTransaction.count({
      where: { userId: await getUserId(PHONES.customer), kind: 'EARN' },
    });
    expect(earned).toBe(2);
  });

  it('voucher tính trên cả bàn và chia đều theo từng lượt gọi', async () => {
    const sessionId = (await openTable('T4').expect(201)).body.id;
    const first = await orderAt(sessionId, 'Nước ép cam tươi', 3);
    const second = await orderAt(sessionId, 'Bánh tiramisu', 3);
    const total = first.total + second.total;
    await pay(sessionId, [first.id, second.id], total - 30_000, 'giam30k').expect(204);
    const { orders } = await getSession(sessionId);
    expect(orders.reduce((sum, order) => sum + order.discountAmount, 0)).toBe(30_000);
    expect(orders.reduce((sum, order) => sum + order.total, 0)).toBe(total - 30_000);
  });

  it('chuyển bàn, gộp bàn giữ nguyên các lượt gọi', async () => {
    const source = (await openTable('L1').expect(201)).body.id;
    const target = (await openTable('L2').expect(201)).body.id;
    await orderAt(source, 'Bánh tiramisu', 1);
    expectError(
      await staff.post(`/api/dining/sessions/${source}/move`).send({ tableId: tables.L2 }),
      409,
      'TABLE_OCCUPIED',
    );
    await staff.post(`/api/dining/sessions/${source}/move`).send({ tableId: tables.L3 }).expect(204);
    await staff.post(`/api/dining/sessions/${source}/merge`).send({ targetSessionId: target }).expect(204);
    expect(await getSession(target)).toMatchObject({ guests: 4, orderCount: 1 });
    const visits = (await getFloor()).flatMap((area) => area.tables).filter(({ visit }) => visit);
    expect(visits.map(({ name }) => name).sort()).toEqual(['L2', 'T4']);
  });

  it('khách đặt bàn, không giữ trùng bàn trùng giờ, đến nơi thì mở bàn', async () => {
    const booking = {
      branchId,
      customerName: 'Khách thử',
      customerPhone: PHONES.customer,
      guests: 4,
      startsAt: '2026-12-26T12:00:00.000Z',
      note: null,
    };
    expectError(
      await customer.post('/api/dining/reservations/mine').send({ ...booking, startsAt: '2026-12-26T18:00:00.000Z' }),
      422,
      'VALIDATION_ERROR',
    );
    const { body } = await customer.post('/api/dining/reservations/mine').send(booking).expect(201);
    await staff.post(`/api/dining/reservations/${body.id}/confirm`).send({ tableId: tables.T5 }).expect(204);
    expectError(
      await staff
        .post('/api/dining/reservations')
        .send({ ...booking, tableId: tables.T5, startsAt: '2026-12-26T13:00:00.000Z' }),
      422,
      'VALIDATION_ERROR',
    );
    setStoreTime('2026-12-26', '18:40');
    await sendDueReminders();
    await sendDueReminders();
    const reminded = await prisma.notification.count({
      where: { userId: await getUserId(PHONES.staff), title: 'Khách đặt bàn sắp đến' },
    });
    expect(reminded).toBe(1);
    const seated = await staff
      .post(`/api/dining/reservations/${body.id}/seat`)
      .send({ tableId: tables.T5 })
      .expect(200);
    expect((await getSession(seated.body.id)).table.name).toBe('T5');
    expectError(
      await customer.post(`/api/dining/reservations/${body.id}/cancel`).send({ reason: 'Bận việc' }),
      409,
      'RESERVATION_CHANGED',
    );
  });

  it('chỉ quản lý sửa sơ đồ bàn, không trùng tên bàn', async () => {
    const [area] = await getFloor();
    const table = { areaId: area!.id, name: 'T1', seats: 2, isActive: true };
    expectError(await staff.post('/api/dining/tables').send(table), 403, 'FORBIDDEN');
    expectError(await manager.post('/api/dining/tables').send(table), 422, 'VALIDATION_ERROR');
    await manager
      .post('/api/dining/tables')
      .send({ ...table, name: 'T9' })
      .expect(204);
    expectError(await customer.get(`/api/dining/floor?branchId=${branchId}`), 403, 'FORBIDDEN');
  });
});
