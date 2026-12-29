import type { StockTransfer, StocktakeDetail } from '@restaurant/shared';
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
import { assertLedgerMatches, getItemId, getStock, getWarehouseId } from './helpers/inventory';
import { getUserId } from './helpers/workforce';

describe('kho, công thức và kiểm kê', () => {
  let admin: Agent;
  let manager: Agent;
  let keeper: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let warehouseId: number;
  let centralId: number;
  let branchId: number;

  const receive = (agent: Agent, items: object[], extra: object = {}) =>
    agent.post('/api/inventory/receipts').send({ warehouseId, extraCost: 0, items, ...extra });
  const review = (agent: Agent, path: string, isApproved = true) =>
    agent.post(`/api/inventory/${path}/review`).send({ isApproved, note: isApproved ? null : 'Sai số lượng' });
  const line = (itemId: number, quantity: number, unitPrice: number, extra: object = {}) => ({
    itemId,
    unitName: 'kg',
    receivedQuantity: quantity,
    acceptedQuantity: quantity,
    unitPrice,
    ...extra,
  });

  beforeAll(async () => {
    [admin, manager, keeper, staff, kitchen, customer] = [
      await loginAs(PHONES.admin),
      await loginAs(PHONES.manager),
      await loginAs(PHONES.storekeeper),
      await loginAs(PHONES.staff),
      await loginAs(PHONES.kitchen),
      await loginAs(PHONES.customer),
    ];
    warehouseId = await getWarehouseId('Q1');
    centralId = await getWarehouseId('KHO-TONG');
    branchId = await getBranchId('Q1');
  });

  it('pha chế bắt đầu làm thì trừ kho theo công thức, làm lại thì trừ thêm và ghi riêng', async () => {
    const orange = await getItemId('CAM');
    const before = await getStock(keeper, warehouseId, orange);
    const id = await placeOrder(customer, branchId);
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    const order = await getOrder(customer, id);
    const juice = order.items.find(({ productName }) => productName === 'Nước ép cam tươi')!;
    const need = Math.round((350 / 0.9) * 2 * 1000) / 1000;
    expect(await getStock(keeper, warehouseId, orange)).toMatchObject({ quantity: before.quantity, reserved: need });

    await cookAll(kitchen, order);
    const cooked = await getStock(keeper, warehouseId, orange);
    expect(cooked.quantity).toBeCloseTo(before.quantity - need, 3);
    expect(cooked.reserved).toBe(0);
    const record = await prisma.orderItem.findUniqueOrThrow({ where: { id: juice.id } });
    expect(record.ingredientCost).toBeGreaterThan(Math.round(need * 40));

    await kitchen.post(`/api/kitchen/items/${juice.id}/remake`).send({ reason: 'Đổ ly' }).expect(204);
    await kitchen.put(`/api/kitchen/items/${juice.id}/status`).send({ status: 'COOKING' }).expect(204);
    expect((await getStock(keeper, warehouseId, orange)).quantity).toBeCloseTo(before.quantity - need * 2, 3);
    const { body } = await keeper
      .get(`/api/inventory/stock/transactions?warehouseId=${warehouseId}&itemId=${orange}`)
      .expect(200);
    expect(body.items.slice(0, 2).map(({ movement }: { movement: string }) => movement)).toEqual(['REMAKE', 'SALE']);
    expect(await assertLedgerMatches()).toEqual([]);
  });

  it('phiếu nhập chỉ cộng tồn khi người khác duyệt, giá vốn tính bình quân gồm chi phí', async () => {
    const cafe = await getItemId('CA-PHE');
    const before = await getStock(keeper, warehouseId, cafe);
    const { body } = await receive(keeper, [line(cafe, 6, 200000)], { extraCost: 60000 }).expect(201);
    expect((await getStock(keeper, warehouseId, cafe)).quantity).toBe(before.quantity);
    expectError(await review(keeper, `receipts/${body.id}`), 403, 'FORBIDDEN');
    const results = await Promise.all([review(manager, `receipts/${body.id}`), review(admin, `receipts/${body.id}`)]);
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
    const after = await getStock(keeper, warehouseId, cafe);
    expect(after.quantity).toBe(before.quantity + 6000);
    expect(after.averageCost).toBeCloseTo((4000 * 180 + 6000 * 210) / 10000, 3);

    const own = await receive(manager, [line(cafe, 1, 200000)]).expect(201);
    expectError(await review(manager, `receipts/${own.body.id}`), 403, 'FORBIDDEN');
    await review(admin, `receipts/${own.body.id}`, false).expect(204);
    expect((await getStock(keeper, warehouseId, cafe)).quantity).toBe(after.quantity);
  });

  it('hàng có hạn phải nhập hạn, xuất trước lô hết hạn sớm và báo sắp hết hạn', async () => {
    const strawberry = await getItemId('DAU-TAY');
    expectError(await receive(keeper, [line(strawberry, 1, 100000)]), 422, 'VALIDATION_ERROR');
    expectError(
      await receive(keeper, [line(strawberry, 1, 100000, { expiresOn: '2026-12-20' })]),
      422,
      'VALIDATION_ERROR',
    );
    const lots = [
      line(strawberry, 2, 100000, { expiresOn: '2027-01-20', lotCode: 'MUON' }),
      line(strawberry, 1, 100000, { expiresOn: '2026-12-27', lotCode: 'SOM' }),
    ];
    const { body } = await receive(keeper, lots).expect(201);
    await review(manager, `receipts/${body.id}`).expect(204);
    expect((await getStock(keeper, warehouseId, strawberry)).alerts).toContain('EXPIRING');

    const issue = await keeper
      .post('/api/inventory/issues')
      .send({ warehouseId, kind: 'DAMAGED', reason: 'Rơi vỡ khay', items: [{ itemId: strawberry, quantity: 1200 }] })
      .expect(201);
    await review(manager, `issues/${issue.body.id}`).expect(204);
    const { body: remaining } = await keeper.get(`/api/inventory/stock/${warehouseId}/${strawberry}/lots`).expect(200);
    expect(remaining.map(({ code }: { code: string }) => code)).not.toContain('SOM');
    expect(remaining.at(-1)).toMatchObject({ code: 'MUON', quantity: 2000 });

    const tooMuch = await keeper
      .post('/api/inventory/issues')
      .send({
        warehouseId,
        kind: 'INTERNAL',
        reason: 'Dùng nội bộ',
        items: [{ itemId: strawberry, quantity: 9_000_000 }],
      })
      .expect(201);
    expectError(await review(manager, `issues/${tooMuch.body.id}`), 409, 'STOCK_SHORT');
    expect(await assertLedgerMatches()).toEqual([]);
  });

  it('hai phiếu xuất duyệt cùng lúc không làm kho âm', async () => {
    const tea = await getItemId('TRA-DEN');
    const create = async () =>
      (
        await keeper
          .post('/api/inventory/issues')
          .send({ warehouseId, kind: 'INTERNAL', reason: 'Pha trà ca', items: [{ itemId: tea, quantity: 1500 }] })
          .expect(201)
      ).body.id as number;
    const ids = [await create(), await create()];
    const results = await Promise.all(ids.map((id) => review(manager, `issues/${id}`)));
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
    expect((await getStock(keeper, warehouseId, tea)).quantity).toBe(500);
  });

  it('chuyển kho đi qua đang vận chuyển, nhận thiếu phải ghi lý do', async () => {
    const sugar = await getItemId('DUONG');
    const before = await getStock(manager, warehouseId, sugar);
    expectError(await keeper.get(`/api/inventory/stock?warehouseId=${centralId}`), 403, 'FORBIDDEN');
    const { body } = await admin
      .post('/api/inventory/transfers')
      .send({
        fromWarehouseId: warehouseId,
        toWarehouseId: centralId,
        reason: 'Gom hàng',
        items: [{ itemId: sugar, quantity: 3000 }],
      })
      .expect(201);
    const send = (agent: Agent, step: string, quantity: number, note: string | null = null) =>
      agent.post(`/api/inventory/transfers/${body.id}/${step}`).send({ note, items: [{ itemId: sugar, quantity }] });
    expectError(await send(admin, 'receive', 3000), 409, 'DOCUMENT_CHANGED');
    await send(manager, 'ship', 2500).expect(204);
    expect((await getStock(manager, warehouseId, sugar)).quantity).toBe(before.quantity - 2500);
    expect(await getStock(admin, centralId, sugar)).toMatchObject({ quantity: 0, incoming: 2500 });
    expectError(await send(manager, 'receive', 2500), 403, 'FORBIDDEN');
    expectError(await send(admin, 'receive', 2400), 422, 'VALIDATION_ERROR');
    await send(admin, 'receive', 2400, 'Rách một túi').expect(204);
    expect(await getStock(admin, centralId, sugar)).toMatchObject({ quantity: 2400, incoming: 0, averageCost: 24 });
    const { body: list } = await manager.get('/api/inventory/transfers').expect(200);
    const transfer = (list.items as StockTransfer[]).find(({ id }) => id === body.id)!;
    expect(transfer).toMatchObject({ status: 'RECEIVED', closeNote: 'Rách một túi' });
    expect(await assertLedgerMatches()).toEqual([]);
  });

  it('người đếm không thấy tồn hệ thống, chênh lệch phải có lý do và chỉ áp dụng khi duyệt', async () => {
    const { body: categories } = await keeper.get('/api/inventory/categories').expect(200);
    const sweeteners = categories.find(({ name }: { name: string }) => name === 'Đường và siro');
    const create = { warehouseId, categoryId: sweeteners.id, assigneeId: await getUserId(PHONES.storekeeper) };
    const { body } = await manager.post('/api/inventory/stocktakes').send(create).expect(201);
    expectError(await manager.post('/api/inventory/stocktakes').send(create), 409, 'CONFLICT');
    const url = `/api/inventory/stocktakes/${body.id}`;
    const { body: sheet } = (await keeper.get(url).expect(200)) as { body: StocktakeDetail };
    expect(sheet.items.every(({ systemQuantity }) => systemQuantity === null)).toBe(true);

    const syrup = await getItemId('SIRO-DAO');
    const stock = await getStock(manager, warehouseId, syrup);
    const counts = await Promise.all(
      sheet.items.map(async ({ item }) => ({
        itemId: item.id,
        countedQuantity: (await getStock(manager, warehouseId, item.id)).quantity - (item.id === syrup ? 500 : 0),
        reason: null as string | null,
      })),
    );
    await keeper.put(`${url}/counts`).send({ items: counts }).expect(204);
    expectError(await keeper.post(`${url}/submit`), 409, 'REASON_REQUIRED');
    counts.find(({ itemId }) => itemId === syrup)!.reason = 'Đổ khi rót';
    await keeper.put(`${url}/counts`).send({ items: counts }).expect(204);
    await keeper.post(`${url}/submit`).expect(204);
    expect((await getStock(manager, warehouseId, syrup)).quantity).toBe(stock.quantity);

    const issue = await keeper
      .post('/api/inventory/issues')
      .send({ warehouseId, kind: 'INTERNAL', reason: 'Dùng nội bộ', items: [{ itemId: syrup, quantity: 100 }] })
      .expect(201);
    await review(manager, `issues/${issue.body.id}`).expect(204);
    await review(manager, `stocktakes/${body.id}`).expect(204);
    expect((await getStock(manager, warehouseId, syrup)).quantity).toBe(stock.quantity - 600);
    const { body: result } = await manager.get(url).expect(200);
    expect(result).toMatchObject({ status: 'APPROVED', varianceValue: -500 * 180 });
    expect(await assertLedgerMatches()).toEqual([]);
  });

  it('thẻ công thức trả đúng tồn kho và quy cách của từng nguyên liệu', async () => {
    const product = await prisma.product.findFirstOrThrow({ where: { name: 'Trà sữa trân châu' } });
    const url = `/api/recipes/${product.id}/supplies?warehouseId=${warehouseId}`;
    const { body } = await manager.get(url).expect(200);
    const tea = await getItemId('TRA-DEN');
    const supply = body.find(({ item }: { item: { id: number } }) => item.id === tea);
    expect(supply).toMatchObject({
      units: [{ name: 'gói', factor: 500 }],
      quantity: (await getStock(manager, warehouseId, tea)).quantity,
    });
    expect(supply.unitCost).toBeGreaterThan(0);
    expectError(await staff.get(url), 403, 'FORBIDDEN');
  });

  it('sửa công thức tạo phiên bản mới, chỉ admin sửa được', async () => {
    const product = await prisma.product.findFirstOrThrow({ where: { name: 'Bánh tiramisu' } });
    const url = `/api/recipes/${product.id}`;
    const { body: before } = await manager.get(url).expect(200);
    expect(before).toMatchObject({ version: 1 });
    const box = await getItemId('HOP-GIAY');
    const input = { note: 'Thêm hộp', items: [{ itemId: box, optionName: null, quantity: 2, wastePercent: 0 }] };
    expectError(await manager.put(url).send(input), 403, 'FORBIDDEN');
    expectError(
      await admin.put(url).send({ ...input, items: [{ ...input.items[0], optionName: 'Không có' }] }),
      422,
      'VALIDATION_ERROR',
    );
    const { body: after } = await admin.put(url).send(input).expect(200);
    expect(after).toMatchObject({ version: 2, cost: 3800 });
    expect(after.versions.map(({ isCurrent }: { isCurrent: boolean }) => isCurrent)).toEqual([true, false]);
  });

  it('báo cáo nhập xuất tồn khớp và nhắc hàng dưới định mức một lần mỗi ngày', async () => {
    const { body } = await manager
      .get(`/api/inventory/stock/report?warehouseId=${warehouseId}&from=2026-12-26&to=2026-12-26`)
      .expect(200);
    for (const row of body.rows) {
      const total =
        row.openingQuantity +
        row.receivedQuantity -
        row.soldQuantity -
        row.wastedQuantity +
        row.otherQuantity +
        row.adjustedQuantity;
      expect(total).toBeCloseTo(row.closingQuantity, 2);
    }
    expect(body.wastedValue).toBeGreaterThan(0);

    const mango = await getItemId('XOAI');
    await keeper
      .put(`/api/inventory/stock/${warehouseId}/${mango}`)
      .send({ minQuantity: 50000, maxQuantity: 90000, location: 'Tủ mát 1' })
      .expect(204);
    await sendDueReminders();
    await sendDueReminders();
    const userId = await getUserId(PHONES.storekeeper);
    expect(await prisma.notification.count({ where: { userId, title: { contains: 'dưới định mức' } } })).toBe(1);
    const { body: suggestions } = await keeper
      .get(`/api/purchasing/suggestions?warehouseId=${warehouseId}`)
      .expect(200);
    const mangoSuggestion = suggestions.find(({ item }: { item: { id: number } }) => item.id === mango);
    expect(mangoSuggestion).toMatchObject({ suggestedQuantity: 75000, supplier: { name: 'Trái cây tươi An Phú' } });
    expectError(await staff.get(`/api/inventory/stock?warehouseId=${warehouseId}`), 403, 'FORBIDDEN');
  });
});
