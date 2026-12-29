import { randomUUID } from 'node:crypto';
import type { KitchenTicket, Overview } from '@restaurant/shared';
import { describe, expect, it } from 'vitest';
import {
  PHONES,
  cookAll,
  expectError,
  findMenuItem,
  getBranchId,
  getOrder,
  loginAs,
  placeOrder,
  setStatus,
} from './helpers/client';

const DAY = '2026-12-26';

async function loginTeam() {
  const [customer, staff, kitchen, manager, branchId] = await Promise.all([
    loginAs(PHONES.customer),
    loginAs(PHONES.staff),
    loginAs(PHONES.kitchen),
    loginAs(PHONES.manager),
    getBranchId('Q1'),
  ]);
  return { customer, staff, kitchen, manager, branchId };
}

describe('xử lý đơn', () => {
  it('đi hết luồng giao hàng, thu tiền rồi mới hoàn thành, và tính vào doanh thu', async () => {
    const { customer, staff, kitchen, manager, branchId } = await loginTeam();
    const overviewUrl = `/api/reports/overview?from=${DAY}&to=${DAY}`;
    const before: Overview = (await manager.get(overviewUrl).expect(200)).body;
    const id = await placeOrder(customer, branchId, {
      type: 'DELIVERY',
      deliveryAddress: '10 Nguyễn Huệ, Quận 1',
      expectedTotal: 144000,
    });

    expectError(await setStatus(staff, id, 'PREPARING'), 409, 'ORDER_CHANGED');
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    expectError(await setStatus(staff, id, 'CONFIRMED'), 409, 'ORDER_CHANGED');
    expectError(await setStatus(staff, id, 'PREPARING'), 409, 'ORDER_CHANGED');

    const order = await getOrder(customer, id);
    await kitchen.put(`/api/kitchen/items/${order.items[0]!.id}/status`).send({ status: 'COOKING' }).expect(204);
    expect((await getOrder(customer, id)).status).toBe('PREPARING');
    await kitchen.put(`/api/kitchen/items/${order.items[0]!.id}/status`).send({ status: 'DONE' }).expect(204);
    expect((await getOrder(customer, id)).status).toBe('PREPARING');
    await cookAll(kitchen, { ...order, items: order.items.slice(1) });
    expect((await getOrder(customer, id)).status).toBe('PREPARED');

    await staff.put(`/api/orders/${id}/delivery-partner`).send({ partner: 'GRAB' }).expect(204);
    for (const status of ['PACKING', 'READY', 'DELIVERING']) await setStatus(staff, id, status).expect(204);
    expectError(await setStatus(staff, id, 'COMPLETED'), 400, 'PAYMENT_REQUIRED');
    await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH' }).expect(204);
    expectError(await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH' }), 409, 'ORDER_CHANGED');
    await setStatus(staff, id, 'COMPLETED').expect(204);

    const done = await getOrder(customer, id);
    expect(done).toMatchObject({ status: 'COMPLETED', paymentStatus: 'PAID' });
    expect(done.history.map(({ toStatus }) => toStatus)).toEqual([
      'PENDING',
      'CONFIRMED',
      'PREPARING',
      'PREPARED',
      'PACKING',
      'READY',
      'DELIVERING',
      'COMPLETED',
    ]);
    expect(done.history.every(({ changedBy }) => changedBy === null)).toBe(true);

    const after: Overview = (await manager.get(overviewUrl).expect(200)).body;
    expect(after.revenue - before.revenue).toBe(144000);
    expect(after.dailyRevenue).toEqual([{ date: DAY, revenue: after.revenue }]);
    expect(after.topProducts[0]).toMatchObject({ productName: 'Nước ép cam tươi' });

    const { body: notifications } = await customer.get('/api/notifications').expect(200);
    expect(notifications.items.filter((item: { orderId: number }) => item.orderId === id)).toHaveLength(4);
  });

  it('nhiều món hoàn thành cùng lúc vẫn chuyển đơn sang đã làm xong', async () => {
    const { customer, staff, kitchen, branchId } = await loginTeam();
    const id = await placeOrder(customer, branchId);
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    const { items } = await getOrder(customer, id);
    const updateAll = (status: string) =>
      Promise.all(
        items.map((item) => kitchen.put(`/api/kitchen/items/${item.id}/status`).send({ status }).expect(204)),
      );
    await updateAll('COOKING');
    await updateAll('DONE');
    const order = await getOrder(customer, id);
    expect(order.status).toBe('PREPARED');
    expect(order.history.filter(({ toStatus }) => toStatus === 'PREPARED')).toHaveLength(1);
  });

  it('làm lại món đưa đơn về đang pha chế', async () => {
    const { customer, staff, kitchen, branchId } = await loginTeam();
    const id = await placeOrder(customer, branchId);
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    const order = await getOrder(customer, id);
    await cookAll(kitchen, order);
    await kitchen.post(`/api/kitchen/items/${order.items[0]!.id}/remake`).send({ reason: 'Pha sai vị' }).expect(204);
    expect((await getOrder(customer, id)).status).toBe('PREPARING');
    const { body } = await kitchen.get(`/api/kitchen/tickets?branchId=${branchId}`).expect(200);
    const ticket = (body as KitchenTicket[]).find(({ orderId }) => orderId === id)!;
    expect(ticket.items[0]).toMatchObject({ status: 'QUEUED', remakeCount: 1, remakeReason: 'Pha sai vị' });
  });

  it('khách chỉ hủy được khi cửa hàng chưa nhận đơn', async () => {
    const { customer, staff, branchId } = await loginTeam();
    const first = await placeOrder(customer, branchId);
    await customer.post(`/api/orders/${first}/cancel`).send({ reason: 'Đổi ý' }).expect(204);
    expect(await getOrder(customer, first)).toMatchObject({ status: 'CANCELLED', cancelReason: 'Đổi ý' });

    const second = await placeOrder(customer, branchId);
    await setStatus(staff, second, 'CONFIRMED').expect(204);
    expectError(await customer.post(`/api/orders/${second}/cancel`).send({ reason: 'Đổi ý' }), 403, 'FORBIDDEN');
  });

  it('đơn đã pha chế chỉ quản lý được hủy, đã thu tiền thì hoàn được một lần', async () => {
    const { customer, staff, kitchen, manager, branchId } = await loginTeam();
    const id = await placeOrder(customer, branchId);
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    await staff
      .post(`/api/payments/orders/${id}/confirm`)
      .send({ method: 'BANK_TRANSFER', reference: 'GD1' })
      .expect(204);
    await cookAll(kitchen, await getOrder(customer, id));

    const cancel = { reason: 'Khách không nhận' };
    expectError(await staff.post(`/api/orders/${id}/cancel`).send(cancel), 403, 'FORBIDDEN');
    expectError(await manager.post(`/api/payments/orders/${id}/refund`).send(cancel), 409, 'ORDER_CHANGED');
    await manager.post(`/api/orders/${id}/cancel`).send(cancel).expect(204);
    expectError(await staff.post(`/api/payments/orders/${id}/refund`).send(cancel), 403, 'FORBIDDEN');
    const refunds = await Promise.all([1, 2].map(() => manager.post(`/api/payments/orders/${id}/refund`).send(cancel)));
    expect(refunds.map(({ status }) => status).sort()).toEqual([204, 409]);
    expect((await getOrder(manager, id)).payments.map(({ kind }) => kind)).toEqual(['CHARGE', 'REFUND']);
  });

  it('đơn tại quầy vào thẳng quầy pha chế', async () => {
    const { staff, kitchen, branchId } = await loginTeam();
    const item = await findMenuItem(branchId, 'Bánh tiramisu');
    const { body } = await staff
      .post('/api/orders/counter')
      .send({
        clientRequestId: randomUUID(),
        branchId,
        paymentMethod: 'CASH',
        customerName: null,
        note: null,
        items: [{ productId: item.id, quantity: 1, optionIds: [], note: null }],
        expectedTotal: item.price,
      })
      .expect(201);
    const order = await getOrder(staff, body.id);
    expect(order).toMatchObject({ type: 'COUNTER', status: 'CONFIRMED', customerName: 'Khách tại quầy' });
    await cookAll(kitchen, order);
    await staff.post(`/api/payments/orders/${body.id}/confirm`).send({ method: 'CASH' }).expect(204);
    await setStatus(staff, body.id, 'COMPLETED').expect(204);
  });
});
