import type { PurchaseOrder, SupplierInvoice } from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { sendDueReminders } from '../src/modules/reminders/reminder.service';
import { type Agent, PHONES, expectError, loginAs } from './helpers/client';
import { assertLedgerMatches, getItemId, getStock, getWarehouseId } from './helpers/inventory';
import { getUserId, setStoreTime } from './helpers/workforce';

describe('mua hàng và công nợ', () => {
  let manager: Agent;
  let keeper: Agent;
  let warehouseId: number;
  let supplierId: number;
  let mango: number;
  let strawberry: number;
  let orderId: number;

  const getOrder = async () => {
    const { body } = await keeper.get(`/api/purchasing/orders?warehouseId=${warehouseId}`).expect(200);
    return (body.items as PurchaseOrder[]).find(({ id }) => id === orderId)!;
  };
  const receive = async (accepted: number, received = accepted) => {
    const { body } = await keeper
      .post('/api/inventory/receipts')
      .send({
        warehouseId,
        purchaseOrderId: orderId,
        documentNo: 'HD01',
        extraCost: 0,
        items: [
          {
            itemId: mango,
            unitName: 'kg',
            receivedQuantity: received,
            acceptedQuantity: accepted,
            unitPrice: 250000,
            expiresOn: '2027-01-02',
            note: accepted < received ? 'Dập nát' : null,
          },
        ],
      })
      .expect(201);
    return body.id as number;
  };
  const approve = (id: number) =>
    manager.post(`/api/inventory/receipts/${id}/review`).send({ isApproved: true, note: null });

  beforeAll(async () => {
    [manager, keeper] = [await loginAs(PHONES.manager), await loginAs(PHONES.storekeeper)];
    warehouseId = await getWarehouseId('Q1');
    supplierId = (await prisma.supplier.findUniqueOrThrow({ where: { code: 'NCC-TRAI-CAY' } })).id;
    [mango, strawberry] = [await getItemId('XOAI'), await getItemId('DAU-TAY')];
  });

  it('nhân viên kho phải có đề xuất được duyệt mới đặt hàng được', async () => {
    const order = {
      supplierId,
      warehouseId,
      requestId: null as number | null,
      expectedOn: '2026-12-27',
      items: [{ itemId: mango, unitName: 'kg', quantity: 10, unitPrice: 250000 }],
    };
    expectError(await keeper.post('/api/purchasing/orders').send(order), 403, 'FORBIDDEN');
    const { body: request } = await keeper
      .post('/api/purchasing/requests')
      .send({ warehouseId, reason: 'Sắp hết xoài', items: [{ itemId: mango, quantity: 10000 }] })
      .expect(201);
    order.requestId = request.id;
    expectError(await keeper.post('/api/purchasing/orders').send(order), 409, 'CONFLICT');
    const review = { isApproved: true, note: null };
    expectError(await keeper.post(`/api/purchasing/requests/${request.id}/review`).send(review), 403, 'FORBIDDEN');
    await manager.post(`/api/purchasing/requests/${request.id}/review`).send(review).expect(204);
    const wrong = { ...order, items: [{ itemId: strawberry, unitName: 'kg', quantity: 1, unitPrice: 90000 }] };
    expectError(await keeper.post('/api/purchasing/orders').send(wrong), 422, 'VALIDATION_ERROR');
    const { body } = await keeper.post('/api/purchasing/orders').send(order).expect(201);
    orderId = body.id;
    expect(await getOrder()).toMatchObject({ status: 'ORDERED', total: 2500000, request: { id: request.id } });
    expect((await getStock(keeper, warehouseId, mango)).incoming).toBe(10000);
    const act = (action: string, reason: string | null = null) =>
      keeper.post(`/api/purchasing/orders/${orderId}/action`).send({ action, reason });
    expectError(await act('CLOSE', 'Giao thiếu'), 409, 'DOCUMENT_CHANGED');
    await act('CONFIRM').expect(204);
  });

  it('nhận nhiều đợt, hàng không đạt không vào kho, đủ hàng thì đóng đơn và tạo công nợ', async () => {
    const before = await getStock(keeper, warehouseId, mango);
    await approve(await receive(6, 7)).expect(204);
    expect(await getOrder()).toMatchObject({ status: 'PARTIAL', items: [{ receivedQuantity: 6 }] });
    expect(await getStock(keeper, warehouseId, mango)).toMatchObject({
      quantity: before.quantity + 6000,
      incoming: 4000,
    });
    const [last, extra] = [await receive(4), await receive(1)];
    await approve(last).expect(204);
    expect(await getOrder()).toMatchObject({ status: 'RECEIVED' });
    expectError(await approve(extra), 409, 'CONFLICT');

    const { body: supplier } = await keeper.get(`/api/purchasing/suppliers/${supplierId}`).expect(200);
    expect(supplier.performance).toMatchObject({ receiptCount: 2, onTimePercent: 100, outstandingAmount: 2500000 });
    expect(supplier.performance.acceptedPercent).toBeCloseTo(((6 / 7 + 1) / 2) * 100, 1);
    const { body: prices } = await keeper.get(`/api/purchasing/items/${mango}/prices`).expect(200);
    expect(prices.current[0]).toMatchObject({ price: 250000, unitCost: 250 });
    expect(prices.history).toHaveLength(1);
    expect(await assertLedgerMatches()).toEqual([]);
  });

  it('trả nợ nhiều lần, không trả vượt và nhân viên kho không xem được công nợ', async () => {
    expectError(await keeper.get('/api/purchasing/invoices'), 403, 'FORBIDDEN');
    const list = async () =>
      (await manager.get('/api/purchasing/invoices?isUnpaid=true').expect(200)).body.items as SupplierInvoice[];
    const invoice = (await list()).find(({ amount }) => amount === 1500000)!;
    expect(invoice).toMatchObject({ issuedOn: '2026-12-26', dueOn: '2027-01-02', isOverdue: false });
    const pay = (amount: number) =>
      manager
        .post(`/api/purchasing/invoices/${invoice.id}/payments`)
        .send({ amount, method: 'BANK_TRANSFER', paidOn: '2026-12-26' });
    const results = await Promise.all([pay(1000000), pay(1000000)]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 422]);
    await pay(500000).expect(204);
    expect((await list()).map(({ id }) => id)).not.toContain(invoice.id);
    const { body: summary } = await manager.get('/api/purchasing/invoices/summary').expect(200);
    expect(summary).toEqual({ outstandingAmount: 1000000, overdueAmount: 0, dueSoonAmount: 1000000 });
  });

  it('nhắc đơn giao trễ cho người mua hàng', async () => {
    const { body } = await manager
      .post('/api/purchasing/orders')
      .send({
        supplierId,
        warehouseId,
        expectedOn: '2026-12-27',
        items: [{ itemId: strawberry, unitName: 'kg', quantity: 2, unitPrice: 88000 }],
      })
      .expect(201);
    setStoreTime('2026-12-28', '08:00');
    await sendDueReminders();
    await sendDueReminders();
    const userId = await getUserId(PHONES.storekeeper);
    expect(await prisma.notification.count({ where: { userId, title: 'Đơn đặt hàng giao trễ' } })).toBe(1);
    await manager
      .post(`/api/purchasing/orders/${body.id}/action`)
      .send({ action: 'CANCEL', reason: 'Nhà cung cấp hết hàng' })
      .expect(204);
  });
});
