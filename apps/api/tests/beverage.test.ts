import { randomUUID } from 'node:crypto';
import type { BranchOption, OrderQueue } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import {
  type Agent,
  PHONES,
  buildCheckout,
  expectError,
  findMenuItem,
  getBranchId,
  getOrder,
  loginAs,
  pickOptions,
  setStatus,
} from './helpers/client';
import { getItemId, getStock, getWarehouseId } from './helpers/inventory';
import { getUserId, setStoreTime } from './helpers/workforce';

const ADDRESS = '10 Nguyễn Huệ, Quận 1';

describe('bán nước tại quầy, giao hàng và gọi số', () => {
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let keeper: Agent;
  let branchId: number;

  async function buildCounterOrder(overrides: Record<string, unknown> = {}, quantity = 1) {
    const juice = await findMenuItem(branchId, 'Nước ép cam tươi');
    return {
      clientRequestId: randomUUID(),
      branchId,
      paymentMethod: 'CASH',
      note: null,
      items: [{ productId: juice.id, quantity, optionIds: [], note: null }],
      expectedTotal: juice.price * quantity,
      ...overrides,
    };
  }
  const sell = async (overrides: Record<string, unknown> = {}, quantity = 1) =>
    staff.post('/api/orders/counter').send(await buildCounterOrder(overrides, quantity));
  const getQueue = async (): Promise<OrderQueue> =>
    (await staff.get(`/api/orders/queue?branchId=${branchId}`).expect(200)).body;

  beforeAll(async () => {
    [staff, kitchen, customer, keeper] = (await Promise.all(
      [PHONES.staff, PHONES.kitchen, PHONES.customer, PHONES.storekeeper].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
  });

  it('nhiều đơn cùng lúc nhận số liên tiếp không trùng, sang ngày mới đếm lại từ 1', async () => {
    const orders = await Promise.all([1, 2, 3, 4].map(() => sell()));
    expect(orders.map(({ body }) => body.queueNumber).sort()).toEqual([1, 2, 3, 4]);
    setStoreTime('2026-12-27', '09:00');
    expect((await sell()).body.queueNumber).toBe(1);
    setStoreTime('2026-12-26', '12:00');
    expect((await sell()).body.queueNumber).toBe(5);
  });

  it('thu tiền ngay khi tạo đơn, gửi lại không thu hai lần, chưa mở ca thì không tạo đơn', async () => {
    const payload = await buildCounterOrder({ isPaid: true, isTakeaway: true });
    const results = await Promise.all([1, 2].map(() => staff.post('/api/orders/counter').send(payload)));
    expect(results.map(({ status }) => status)).toEqual([201, 201]);
    const order = await getOrder(staff, results[0]!.body.id);
    expect(order).toMatchObject({ paymentStatus: 'PAID', isTakeaway: true, payments: [{ kind: 'CHARGE' }] });
    expect(order.payments).toHaveLength(1);

    const cashierId = await getUserId(PHONES.staff);
    const session = await prisma.cashSession.findFirstOrThrow({ where: { cashierId, status: 'OPEN' } });
    await prisma.cashSession.update({ where: { id: session.id }, data: { openKey: null } });
    const count = await prisma.order.count();
    expectError(await sell({ isPaid: true }), 409, 'CASH_SESSION_REQUIRED');
    expect(await prisma.order.count()).toBe(count);
    await prisma.cashSession.update({ where: { id: session.id }, data: { openKey: session.openKey } });
  });

  it('pha xong cả đơn thì số chuyển sang mời nhận, đưa khách xong thì hết trên bảng', async () => {
    const { body } = await sell({ isPaid: true }, 2);
    const has = (entries: OrderQueue['ready']) => entries.some(({ orderId }) => orderId === body.id);
    expect(has((await getQueue()).preparing)).toBe(true);
    const update = (status: string) => kitchen.put(`/api/kitchen/orders/${body.id}/status`).send({ status });
    await update('COOKING').expect(204);
    expectError(await update('COOKING'), 409, 'ORDER_CHANGED');
    await update('DONE').expect(204);
    expect(has((await getQueue()).ready)).toBe(true);
    await setStatus(staff, body.id, 'COMPLETED').expect(204);
    const { preparing, ready } = await getQueue();
    expect(has([...preparing, ...ready])).toBe(false);
    expectError(await customer.get(`/api/orders/queue?branchId=${branchId}`), 403, 'FORBIDDEN');
  });

  it('nhân viên nhận đơn giao qua điện thoại, ghi sẵn bên giao', async () => {
    const delivery = { type: 'DELIVERY', customerPhone: '0987654321', customerName: 'Chị Hoa' };
    expectError(await sell(delivery), 422, 'VALIDATION_ERROR');
    expectError(await sell({ type: 'DELIVERY', deliveryAddress: ADDRESS }), 422, 'VALIDATION_ERROR');
    const { body } = await sell({
      ...delivery,
      deliveryAddress: ADDRESS,
      deliveryPartner: 'GRAB',
      expectedTotal: 42000 + 15000,
    });
    expect(await getOrder(staff, body.id)).toMatchObject({
      status: 'CONFIRMED',
      deliveryAddress: ADDRESS,
      deliveryFee: 15000,
      deliveryPartner: 'GRAB',
      isTakeaway: true,
    });
    for (const status of ['COOKING', 'DONE']) {
      await kitchen.put(`/api/kitchen/orders/${body.id}/status`).send({ status }).expect(204);
    }
    for (const status of ['PACKING', 'READY', 'DELIVERING']) await setStatus(staff, body.id, status).expect(204);
  });

  it('đơn giao dưới mức tối thiểu bị từ chối, đủ mức thì miễn phí giao', async () => {
    const juice = await findMenuItem(branchId, 'Nước ép cam tươi');
    const order = async (quantity: number, expectedTotal: number) =>
      customer.post('/api/orders').send(
        await buildCheckout(branchId, {
          type: 'DELIVERY',
          deliveryAddress: ADDRESS,
          items: [{ productId: juice.id, quantity, optionIds: [], note: null }],
          expectedTotal,
        }),
      );
    await prisma.branch.update({ where: { id: branchId }, data: { minDeliverySubtotal: 60000 } });
    expectError(await order(1, 57000), 409, 'DELIVERY_MINIMUM');
    await prisma.branch.update({ where: { id: branchId }, data: { minDeliverySubtotal: 0 } });
    const { body } = await order(5, 210000);
    expect(await getOrder(customer, body.id)).toMatchObject({ deliveryFee: 0, total: 210000 });
  });

  it('báo hết topping là áp dụng cho mọi món ở chi nhánh đó, chi nhánh khác vẫn bán', async () => {
    const url = `/api/menu/branches/${branchId}/options`;
    const toggle = (agent: Agent, name: string, isAvailable: boolean) =>
      agent.put(`${url}/availability`).send({ name, isAvailable });
    expectError(await toggle(customer, 'Kem phô mai', false), 403, 'FORBIDDEN');
    expectError(await toggle(kitchen, 'Không có', false), 404, 'NOT_FOUND');
    const tea = await findMenuItem(branchId, 'Trà đào cam sả');
    const optionIds = pickOptions(tea, 'Size M', '50% đường', 'Ít đá', 'Kem phô mai');
    const order = {
      items: [{ productId: tea.id, quantity: 1, optionIds, note: null }],
      expectedTotal: 39000 + 12000,
    };
    await toggle(kitchen, 'Kem phô mai', false).expect(204);
    await toggle(kitchen, 'Kem phô mai', false).expect(204);
    const { body: options } = await kitchen.get(url).expect(200);
    expect((options as BranchOption[]).find(({ name }) => name === 'Kem phô mai')).toMatchObject({
      groupName: 'Topping',
      productCount: 8,
      isAvailable: false,
    });
    expectError(await sell(order), 409, 'MENU_CHANGED');
    const isSoldIn = async (id: number) =>
      (await findMenuItem(id, 'Trà vải')).optionGroups
        .flatMap((group) => group.options)
        .find(({ name }) => name === 'Kem phô mai')!.isAvailable;
    expect([await isSoldIn(branchId), await isSoldIn(await getBranchId('TD'))]).toEqual([false, true]);
    await toggle(kitchen, 'Kem phô mai', true).expect(204);
    expect((await sell(order)).status).toBe(201);
  });

  it('hết size thì món bắt buộc chọn size tạm ngừng bán', async () => {
    const setSizes = async (isAvailable: boolean) => {
      for (const name of ['Size M', 'Size L']) {
        await kitchen
          .put(`/api/menu/branches/${branchId}/options/availability`)
          .send({ name, isAvailable })
          .expect(204);
      }
    };
    await setSizes(false);
    expect((await findMenuItem(branchId, 'Trà chanh')).isAvailable).toBe(false);
    expect((await findMenuItem(branchId, 'Cà phê sữa đá')).isAvailable).toBe(true);
    await setSizes(true);
    expect((await findMenuItem(branchId, 'Trà chanh')).isAvailable).toBe(true);
  });

  it('trừ kho đúng ly, đường và đá theo lựa chọn của khách', async () => {
    const warehouseId = await getWarehouseId('Q1');
    const codes = ['LY-L', 'LY-M', 'DUONG', 'DA-VIEN'];
    const ids = await Promise.all(codes.map(getItemId));
    const read = () => Promise.all(ids.map(async (itemId) => (await getStock(keeper, warehouseId, itemId)).quantity));
    const before = await read();
    const tea = await findMenuItem(branchId, 'Trà sữa ô long');
    const optionIds = pickOptions(tea, 'Size L', '50% đường', 'Không đá');
    const { body } = await sell({
      items: [{ productId: tea.id, quantity: 2, optionIds, note: null }],
      expectedTotal: (38000 + 7000) * 2,
    });
    await kitchen.put(`/api/kitchen/orders/${body.id}/status`).send({ status: 'COOKING' }).expect(204);
    const after = await read();
    expect(after.map((quantity, index) => before[index]! - quantity)).toEqual([2, 0, 25, 0]);
  });
});
