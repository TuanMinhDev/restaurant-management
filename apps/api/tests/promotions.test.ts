import type { CustomerDetail, LoyaltySummary, Voucher } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import {
  type Agent,
  PHONES,
  buildCheckout,
  cookAll,
  expectError,
  getBranchId,
  getOrder,
  loginAs,
  placeOrder,
  setStatus,
} from './helpers/client';
import { getUserId } from './helpers/workforce';

const BASE_VOUCHER = {
  code: 'TET2027',
  name: 'Tết giảm giá',
  kind: 'AMOUNT',
  value: 20_000,
  maxDiscount: null,
  minSubtotal: 0,
  branchId: null,
  orderType: null,
  minTier: 'MEMBER',
  isFirstOrder: false,
  isPublic: true,
  isActive: true,
  startsOn: '2026-12-01',
  endsOn: '2027-01-31',
  usageLimit: 1,
  perCustomerLimit: 1,
};

describe('khách hàng, voucher, điểm, đánh giá và khiếu nại', () => {
  let admin: Agent;
  let manager: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let branchId: number;
  let customerId: number;
  let subtotal: number;
  let completedId: number;

  const getLoyalty = async (): Promise<LoyaltySummary> =>
    (await customer.get('/api/promotions/loyalty/mine').expect(200)).body;
  const checkout = async (overrides: Record<string, unknown>) =>
    customer.post('/api/orders').send(await buildCheckout(branchId, overrides));

  async function complete(id: number) {
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    await cookAll(kitchen, await getOrder(staff, id));
    await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH', reference: null }).expect(204);
    for (const status of ['PACKING', 'READY', 'COMPLETED']) await setStatus(staff, id, status).expect(204);
  }

  beforeAll(async () => {
    [admin, manager, staff, kitchen, customer] = (await Promise.all(
      [PHONES.admin, PHONES.manager, PHONES.staff, PHONES.kitchen, PHONES.customer].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
    customerId = await getUserId(PHONES.customer);
    subtotal = (await buildCheckout(branchId)).expectedTotal;
  });

  it('mã đơn đầu giảm đúng mức trần và chỉ dùng một lần', async () => {
    const discount = Math.min(Math.floor(subtotal * 0.2), 50_000);
    const { body: preview } = await customer
      .post('/api/promotions/preview')
      .send({ branchId, type: 'PICKUP', subtotal, voucherCode: 'chaoban', pointsUsed: 0, customerPhone: null })
      .expect(200);
    expect(preview).toMatchObject({ discountAmount: discount, total: subtotal - discount });
    expectError(await checkout({ voucherCode: 'CHAOBAN' }), 409, 'PRICE_CHANGED');
    completedId = await placeOrder(customer, branchId, {
      voucherCode: 'CHAOBAN',
      expectedTotal: subtotal - discount,
    });
    expect(await getOrder(customer, completedId)).toMatchObject({ discountAmount: discount, voucherCode: 'CHAOBAN' });
    expectError(
      await checkout({ voucherCode: 'CHAOBAN', expectedTotal: subtotal - discount }),
      422,
      'VALIDATION_ERROR',
    );
  });

  it('hai đơn tranh lượt cuối của mã thì chỉ một đơn được, hủy đơn trả lại lượt', async () => {
    expectError(await manager.post('/api/promotions/vouchers').send(BASE_VOUCHER), 403, 'FORBIDDEN');
    await admin.post('/api/promotions/vouchers').send(BASE_VOUCHER).expect(201);
    expectError(await admin.post('/api/promotions/vouchers').send(BASE_VOUCHER), 422, 'VALIDATION_ERROR');
    const order = { voucherCode: 'TET2027', expectedTotal: subtotal - 20_000 };
    const results = await Promise.all([checkout(order), checkout(order)]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 422]);
    const { id } = results.find(({ status }) => status === 201)!.body;
    await customer.post(`/api/orders/${id}/cancel`).send({ reason: 'Đổi ý' }).expect(204);
    const voucher = await prisma.voucher.findUniqueOrThrow({ where: { code: 'TET2027' } });
    expect(voucher.usedCount).toBe(0);
    const { body: mine } = await customer.get('/api/promotions/vouchers/mine').expect(200);
    expect((mine as Voucher[]).map(({ code }) => code)).toContain('TET2027');
  });

  it('hoàn thành đơn được tích điểm, dùng điểm trừ tiền, hủy đơn hoàn điểm', async () => {
    await complete(completedId);
    const { total } = await getOrder(customer, completedId);
    const earned = Math.floor(total / 20_000);
    expect(await getLoyalty()).toMatchObject({ points: earned, tier: 'MEMBER', yearlySpend: total });
    expectError(await checkout({ pointsUsed: 9_999, expectedTotal: 0 }), 422, 'VALIDATION_ERROR');
    const id = await placeOrder(customer, branchId, { pointsUsed: 2, expectedTotal: subtotal - 2_000 });
    expect((await getLoyalty()).points).toBe(earned - 2);
    await customer.post(`/api/orders/${id}/cancel`).send({ reason: 'Đổi ý' }).expect(204);
    expect((await getLoyalty()).points).toBe(earned);
  });

  it('đánh giá đơn đã xong một lần, sao thấp báo quản lý, quản lý trả lời', async () => {
    const pendingId = await placeOrder(customer, branchId);
    const review = (orderId: number) =>
      customer.post('/api/feedback/reviews').send({ orderId, rating: 2, comment: 'Món hơi nguội' });
    expectError(await review(pendingId), 409, 'CONFLICT');
    await review(completedId).expect(204);
    expectError(await review(completedId), 409, 'CONFLICT');
    const noticed = await prisma.notification.count({
      where: { userId: await getUserId(PHONES.manager), title: 'Khách đánh giá 2 sao' },
    });
    expect(noticed).toBe(1);
    const { body } = await manager.get('/api/feedback/reviews').expect(200);
    await manager.post(`/api/feedback/reviews/${body.items[0].id}/reply`).send({ reply: 'Xin lỗi bạn' }).expect(204);
    const mine = await customer.get(`/api/feedback/reviews/orders/${completedId}`).expect(200);
    expect(mine.body).toMatchObject({ rating: 2, reply: 'Xin lỗi bạn' });
    const summary = await manager.get('/api/feedback/reviews/summary').expect(200);
    expect(summary.body).toMatchObject({ average: 2, count: 1 });
    expectError(await staff.get('/api/feedback/reviews'), 403, 'FORBIDDEN');
  });

  it('khiếu nại được giao người xử lý và bồi thường bằng voucher riêng', async () => {
    const complaint = { orderId: completedId, kind: 'FOOD', description: 'Phần ăn bị thiếu một món' };
    const { body } = await customer.post('/api/feedback/complaints/mine').send(complaint).expect(201);
    expectError(await customer.post('/api/feedback/complaints/mine').send(complaint), 409, 'CONFLICT');
    await manager
      .post(`/api/feedback/complaints/${body.id}/assign`)
      .send({ assigneeId: await getUserId(PHONES.staff) })
      .expect(204);
    const resolve = () =>
      manager
        .post(`/api/feedback/complaints/${body.id}/resolve`)
        .send({ isAccepted: true, resolution: 'Tặng voucher bù món thiếu', compensation: 45_000 });
    await resolve().expect(204);
    expectError(await resolve(), 409, 'CONFLICT');
    const { body: mine } = await customer.get('/api/feedback/complaints/mine').expect(200);
    expect(mine[0]).toMatchObject({ status: 'RESOLVED', voucherCode: expect.any(String) });
    const order = { voucherCode: mine[0].voucherCode, expectedTotal: subtotal - 45_000 };
    expectError(await admin.post('/api/orders').send(await buildCheckout(branchId, order)), 422, 'VALIDATION_ERROR');
    await placeOrder(customer, branchId, order);
  });

  it('quản lý tra cứu khách, chỉnh điểm có lý do, lọc theo hạng', async () => {
    const { body: found } = await staff.get(`/api/customers/lookup?phone=${PHONES.customer}`).expect(200);
    expect(found).toMatchObject({ id: customerId, tier: 'MEMBER' });
    expectError(await staff.get('/api/customers'), 403, 'FORBIDDEN');
    const before = (await getLoyalty()).points;
    await manager.post(`/api/customers/${customerId}/points`).send({ points: 5, reason: 'Bù điểm thiếu' }).expect(204);
    expectError(
      await manager.post(`/api/customers/${customerId}/points`).send({ points: -9_000, reason: 'Trừ quá' }),
      422,
      'VALIDATION_ERROR',
    );
    await manager.put(`/api/customers/${customerId}/note`).send({ note: 'Không ăn hành' }).expect(204);
    const detail: CustomerDetail = (await manager.get(`/api/customers/${customerId}`).expect(200)).body;
    expect(detail).toMatchObject({ points: before + 5, note: 'Không ăn hành', orderCount: 1 });
    expect(detail.reviews).toHaveLength(1);
    const count = async (tier: string) => (await manager.get(`/api/customers?tier=${tier}`).expect(200)).body.total;
    expect([await count('MEMBER'), await count('GOLD')]).toEqual([1, 0]);
  });
});
