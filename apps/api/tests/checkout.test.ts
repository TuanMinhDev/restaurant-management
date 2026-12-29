import { describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import {
  PHONES,
  buildCheckout,
  expectError,
  findMenuItem,
  getBranchId,
  getOrder,
  loginAs,
  pickOptions,
  placeOrder,
} from './helpers/client';

describe('đặt đơn', () => {
  it('tính tiền theo giá trên máy chủ, gồm topping và phí giao', async () => {
    const [customer, branchId] = [await loginAs(PHONES.customer), await getBranchId('Q1')];
    const tea = await findMenuItem(branchId, 'Trà sữa trân châu');
    const optionIds = pickOptions(tea, 'Size L', '50% đường', 'Ít đá', 'Trân châu đen');
    const id = await placeOrder(customer, branchId, {
      type: 'DELIVERY',
      deliveryAddress: '10 Nguyễn Huệ, Quận 1',
      items: [{ productId: tea.id, quantity: 2, optionIds, note: 'Ít ngọt' }],
      expectedTotal: (35000 + 7000 + 6000) * 2 + 15000,
    });
    expect(await getOrder(customer, id)).toMatchObject({
      status: 'PENDING',
      subtotal: 96000,
      deliveryFee: 15000,
      total: 111000,
      items: [{ quantity: 2, lineTotal: 96000, note: 'Ít ngọt' }],
    });
  });

  it('từ chối khi tổng tiền khách thấy khác giá thật', async () => {
    const [customer, branchId] = [await loginAs(PHONES.customer), await getBranchId('Q1')];
    const response = await customer.post('/api/orders').send(await buildCheckout(branchId, { expectedTotal: 1000 }));
    expectError(response, 409, 'PRICE_CHANGED');
  });

  it('bắt buộc chọn size và không nhận lựa chọn của món khác', async () => {
    const [customer, branchId] = [await loginAs(PHONES.customer), await getBranchId('Q1')];
    const tea = await findMenuItem(branchId, 'Trà sữa trân châu');
    const peach = await findMenuItem(branchId, 'Trà đào cam sả');
    const submit = async (optionIds: number[]) =>
      customer
        .post('/api/orders')
        .send(await buildCheckout(branchId, { items: [{ productId: tea.id, quantity: 1, optionIds, note: null }] }));
    expectError(await submit([]), 409, 'MENU_CHANGED');
    expectError(
      await submit([...pickOptions(tea, 'Size M', '100% đường', 'Đá bình thường'), ...pickOptions(peach, 'Size M')]),
      409,
      'MENU_CHANGED',
    );
  });

  it('gửi lại cùng yêu cầu không tạo đơn thứ hai', async () => {
    const [customer, branchId] = [await loginAs(PHONES.customer), await getBranchId('Q1')];
    const payload = await buildCheckout(branchId);
    const responses = await Promise.all([1, 2, 3].map(() => customer.post('/api/orders').send(payload)));
    expect(new Set(responses.map(({ body }) => body.id)).size).toBe(1);
    expect(await prisma.order.count({ where: { clientRequestId: payload.clientRequestId } })).toBe(1);
  });

  it('không nhận đơn khi món hết hoặc chi nhánh tạm ngừng', async () => {
    const [customer, manager] = [await loginAs(PHONES.customer), await loginAs(PHONES.manager)];
    const branchId = await getBranchId('Q1');
    const item = await findMenuItem(branchId, 'Bánh tiramisu');
    const payload = await buildCheckout(branchId);
    const availabilityUrl = `/api/menu/branches/${branchId}/products/${item.id}/availability`;

    await manager.put(availabilityUrl).send({ isAvailable: false }).expect(204);
    expectError(await customer.post('/api/orders').send(payload), 409, 'MENU_CHANGED');
    await manager.put(availabilityUrl).send({ isAvailable: true }).expect(204);

    const toggleUrl = `/api/branches/${branchId}/accepting-orders`;
    await manager.put(toggleUrl).send({ isAcceptingOrders: false }).expect(200);
    expectError(await customer.post('/api/orders').send(payload), 409, 'BRANCH_CLOSED');
    await manager.put(toggleUrl).send({ isAcceptingOrders: true }).expect(200);
  });

  it('không nhận đơn ngoài giờ mở cửa', async () => {
    const [customer, branchId] = [await loginAs(PHONES.customer), await getBranchId('TD')];
    await prisma.branch.update({ where: { id: branchId }, data: { openTime: '18:00', closeTime: '22:00' } });
    expectError(await customer.post('/api/orders').send(await buildCheckout(branchId)), 409, 'BRANCH_CLOSED');
    await prisma.branch.update({ where: { id: branchId }, data: { openTime: '06:00', closeTime: '23:00' } });
  });

  it('giá riêng của chi nhánh chỉ áp dụng cho chi nhánh đó và có lịch sử', async () => {
    const manager = await loginAs(PHONES.manager);
    const [first, second] = [await getBranchId('Q1'), await getBranchId('TD')];
    const item = await findMenuItem(first, 'Nước ép dưa hấu');
    await manager.put(`/api/menu/branches/${first}/products/${item.id}/price`).send({ price: 39000 }).expect(204);
    expect((await findMenuItem(first, item.name)).price).toBe(39000);
    expect((await findMenuItem(second, item.name)).price).toBe(35000);
    const { body } = await manager.get(`/api/menu/products/${item.id}/price-history`).expect(200);
    expect(body[0]).toMatchObject({ newPrice: 39000, oldPrice: null, branchName: 'Chi nhánh Quận 1' });
    expectError(
      await manager.put(`/api/menu/branches/${second}/products/${item.id}/price`).send({ price: 1 }),
      403,
      'FORBIDDEN',
    );
  });
});
