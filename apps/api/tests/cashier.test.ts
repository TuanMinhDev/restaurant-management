import { randomUUID } from 'node:crypto';
import type { CashSessionDetail } from '@restaurant/shared';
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

describe('ca tiền, đối soát và giao hàng', () => {
  let manager: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let branchId: number;

  const getSession = async (agent: Agent): Promise<CashSessionDetail> =>
    (await agent.get(`/api/cashier/session?branchId=${branchId}`).expect(200)).body;

  async function createCounterOrder(paymentMethod: string) {
    const { items, expectedTotal } = await buildCheckout(branchId);
    const { body } = await staff
      .post('/api/orders/counter')
      .send({
        clientRequestId: randomUUID(),
        branchId,
        items,
        expectedTotal,
        paymentMethod,
        customerName: '',
        note: '',
      })
      .expect(201);
    return { id: body.id as number, total: expectedTotal };
  }

  async function prepareDelivery(overrides: Record<string, unknown> = {}) {
    const { deliveryFee } = await prisma.branch.findUniqueOrThrow({ where: { id: branchId } });
    const { expectedTotal } = await buildCheckout(branchId);
    const id = await placeOrder(customer, branchId, {
      type: 'DELIVERY',
      deliveryAddress: '12 Nguyễn Huệ, Quận 1',
      expectedTotal: expectedTotal + deliveryFee,
      ...overrides,
    });
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    await cookAll(kitchen, await getOrder(staff, id));
    await setStatus(staff, id, 'PACKING').expect(204);
    await setStatus(staff, id, 'READY').expect(204);
    return { id, total: expectedTotal + deliveryFee };
  }

  beforeAll(async () => {
    [manager, staff, kitchen, customer] = (await Promise.all(
      [PHONES.manager, PHONES.staff, PHONES.kitchen, PHONES.customer].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
    await prisma.cashSession.deleteMany();
  });

  it('không mở ca thì không thu được tiền mặt, mở rồi thì cộng đúng vào ca', async () => {
    const { id, total } = await createCounterOrder('CASH');
    const pay = () => staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH', reference: null });
    expectError(await pay(), 409, 'CASH_SESSION_REQUIRED');
    await staff.post('/api/cashier/session').send({ branchId, openingFloat: 500_000 }).expect(201);
    expectError(await staff.post('/api/cashier/session').send({ branchId, openingFloat: 0 }), 409, 'CONFLICT');
    await pay().expect(204);
    const { totals } = await getSession(staff);
    expect(totals).toMatchObject({ cashSales: total, expectedCash: 500_000 + total, paymentCount: 1 });
  });

  it('chi tiền không vượt số trong két và sinh khoản chi chờ duyệt', async () => {
    const pay = (amount: number) =>
      staff
        .post(`/api/cashier/session/movements?branchId=${branchId}`)
        .send({ kind: 'CASH_OUT', amount, reason: 'Mua đá viên', expenseCategory: 'SUPPLIES' });
    expectError(await pay(99_000_000), 422, 'VALIDATION_ERROR');
    await pay(40_000).expect(204);
    const expense = await prisma.expense.findFirstOrThrow({ where: { description: 'Mua đá viên' } });
    expect(expense).toMatchObject({ amount: 40_000, status: 'PENDING', method: 'CASH' });
    expectError(
      await staff.post(`/api/expenses/${expense.id}/review`).send({ isApproved: true, note: null }),
      403,
      'FORBIDDEN',
    );
    await manager.post(`/api/expenses/${expense.id}/review`).send({ isApproved: true, note: null }).expect(204);
  });

  it('đơn giao phải chọn Grab hoặc Xanh SM rồi mới giao, thu tiền xong mới hoàn thành', async () => {
    const { id, total } = await prepareDelivery();
    const choose = (agent: Agent, partner: string) => agent.put(`/api/orders/${id}/delivery-partner`).send({ partner });
    expectError(await setStatus(staff, id, 'DELIVERING'), 409, 'DELIVERY_PARTNER_REQUIRED');
    expectError(await choose(customer, 'GRAB'), 403, 'FORBIDDEN');
    expectError(await choose(staff, 'SHOPEE'), 422, 'VALIDATION_ERROR');
    await choose(staff, 'GRAB').expect(204);
    await choose(staff, 'XANH_SM').expect(204);
    await setStatus(staff, id, 'DELIVERING').expect(204);
    expect(await getOrder(customer, id)).toMatchObject({ status: 'DELIVERING', deliveryPartner: 'XANH_SM' });

    const find = async (partner: string): Promise<number[]> => {
      const { body } = await staff.get(`/api/orders?branchId=${branchId}&deliveryPartner=${partner}`).expect(200);
      return body.items.map((order: { id: number }) => order.id);
    };
    expect(await find('XANH_SM')).toContain(id);
    expect(await find('GRAB')).not.toContain(id);

    expectError(await setStatus(staff, id, 'COMPLETED'), 400, 'PAYMENT_REQUIRED');
    await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH', reference: null }).expect(204);
    await setStatus(staff, id, 'COMPLETED').expect(204);
    expectError(await choose(staff, 'GRAB'), 409, 'ORDER_CHANGED');
    const { body: report } = await manager
      .get(`/api/reports/sales?branchId=${branchId}&from=2026-12-26&to=2026-12-26`)
      .expect(200);
    expect(report.byPartner).toEqual([{ partner: 'XANH_SM', orders: 1, revenue: total }]);
  });

  it('đơn chọn chuyển khoản chưa trả thì không cho giao, đối soát được từng giao dịch', async () => {
    const { id, total } = await prepareDelivery({ paymentMethod: 'BANK_TRANSFER' });
    await staff.put(`/api/orders/${id}/delivery-partner`).send({ partner: 'GRAB' }).expect(204);
    expectError(await setStatus(staff, id, 'DELIVERING'), 409, 'PAYMENT_REQUIRED');
    await staff
      .post(`/api/payments/orders/${id}/confirm`)
      .send({ method: 'BANK_TRANSFER', reference: 'FT001' })
      .expect(204);
    const { body } = await manager.get(`/api/cashier/transfers?branchId=${branchId}&date=2026-12-26`).expect(200);
    const transfer = body.find((payment: { orderId: number }) => payment.orderId === id);
    expect(transfer).toMatchObject({ amount: total, reference: 'FT001', reconciledBy: null });
    const reconcile = () =>
      manager.post(`/api/cashier/transfers/${transfer.id}/reconcile`).send({ isReconciled: true });
    await reconcile().expect(204);
    expectError(await reconcile(), 409, 'CONFLICT');
    expectError(
      await staff.post(`/api/cashier/transfers/${transfer.id}/reconcile`).send({ isReconciled: false }),
      403,
      'FORBIDDEN',
    );
  });

  it('chốt ca lệch phải ghi lý do, người thu không tự duyệt ca của mình', async () => {
    const { totals } = await getSession(staff);
    const close = (countedCash: number, note: string | null) =>
      staff.post(`/api/cashier/session/close?branchId=${branchId}`).send({ countedCash, note });
    expectError(await close(totals.expectedCash - 20_000, null), 422, 'VALIDATION_ERROR');
    const { body } = await close(totals.expectedCash - 20_000, 'Thối nhầm khách').expect(200);
    expect(body.difference).toBe(-20_000);
    expect(await getSession(staff)).toBeNull();
    expectError(await staff.post(`/api/cashier/sessions/${body.id}/review`).send({ note: null }), 403, 'FORBIDDEN');
    await manager.post(`/api/cashier/sessions/${body.id}/review`).send({ note: 'Đã nhắc' }).expect(204);
    const mine = await staff.get('/api/cashier/sessions').expect(200);
    expect(mine.body.items[0]).toMatchObject({ status: 'REVIEWED', difference: -20_000 });
  });
});
