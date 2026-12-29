import { randomUUID } from 'node:crypto';
import {
  type Anomaly,
  type DemandForecast,
  type MenuInsight,
  type StaffingInsight,
  addDays,
  toStoreDateTime,
} from '@restaurant/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { forecastQuantity, measureAccuracy } from '../src/modules/insights/forecast.calculator';
import { type Agent, PHONES, expectError, getBranchId, loginAs } from './helpers/client';
import { MONDAY, getUserId, setStoreTime } from './helpers/workforce';

describe('dự báo, phân tích thực đơn, gợi ý nhân sự và cảnh báo', () => {
  let manager: Agent;
  let staff: Agent;
  let branchId: number;
  let staffId: number;
  let products: Record<string, number>;

  async function addSale(
    date: string,
    time: string,
    lines: Record<string, [quantity: number, price: number, cost: number]>,
  ) {
    const at = toStoreDateTime(date, time);
    const items = Object.entries(lines).map(([name, [quantity, price, cost]]) => ({
      productId: products[name]!,
      productName: name,
      unitPrice: price,
      quantity,
      lineTotal: price * quantity,
      ingredientCost: cost * quantity,
    }));
    const total = items.reduce((sum, { lineTotal }) => sum + lineTotal, 0);
    await prisma.order.create({
      data: {
        code: randomUUID().slice(0, 20),
        clientRequestId: randomUUID(),
        branchId,
        createdById: staffId,
        type: 'COUNTER',
        status: 'COMPLETED',
        paymentMethod: 'CASH',
        paymentStatus: 'PAID',
        customerName: 'Khách lẻ',
        subtotal: total,
        total,
        createdAt: at,
        completedAt: at,
        items: { create: items },
      },
    });
  }

  beforeAll(async () => {
    setStoreTime(MONDAY, '09:00');
    [manager, staff] = (await Promise.all([PHONES.manager, PHONES.staff].map((phone) => loginAs(phone)))) as [
      Agent,
      Agent,
    ];
    branchId = await getBranchId('Q1');
    staffId = await getUserId(PHONES.staff);
    products = Object.fromEntries((await prisma.product.findMany()).map(({ id, name }) => [name, id]));
    for (const week of [1, 2, 3, 4]) {
      const monday = addDays(MONDAY, -7 * week);
      await addSale(monday, '12:10', {
        'Trà sữa trân châu': [10, 65_000, 30_000],
        'Bánh tiramisu': [2, 45_000, 15_000],
      });
      await addSale(monday, '12:40', {
        'Trà sữa trân châu': [10, 65_000, 30_000],
        'Cà phê sữa đá': [12, 29_000, 25_000],
      });
    }
  });

  it('công thức dự báo ưu tiên tuần gần nhất và không đếm ngày chưa mở bán', () => {
    const history = new Map([
      ['2026-12-21', 20],
      ['2026-12-14', 10],
    ]);
    expect(forecastQuantity(history, '2026-12-28', '2026-12-14', '2026-12-27')).toBeCloseTo((20 * 4 + 10 * 3) / 7);
    expect(forecastQuantity(history, '2026-12-28', null, '2026-12-27')).toBe(0);
    expect(measureAccuracy([{ expected: 8, actual: 10 }])).toBeCloseTo(0.8);
    expect(measureAccuracy([])).toBeNull();
  });

  it('dự báo món bán theo đúng thứ trong tuần và tính ra nguyên liệu thiếu', async () => {
    const load = async (): Promise<DemandForecast> =>
      (await manager.get(`/api/insights/forecast?branchId=${branchId}`).expect(200)).body;
    const forecast = await load();
    expect(forecast).toMatchObject({ weeksOfData: 4, accuracy: 1 });
    expect(forecast.products[0]).toMatchObject({ productName: 'Trà sữa trân châu', total: 20 });
    expect(forecast.products[0]!.quantities).toEqual([20, 0, 0, 0, 0, 0, 0]);
    const creamer = forecast.ingredients.find(({ itemName }) => itemName === 'Bột sữa béo')!;
    expect(creamer).toMatchObject({ shortage: 0, runsOutOn: null });
    const warehouse = await prisma.warehouse.findFirstOrThrow({ where: { branchId, isSalesDefault: true } });
    await prisma.stockBalance.update({
      where: { warehouseId_itemId: { warehouseId: warehouse.id, itemId: creamer.itemId } },
      data: { quantity: 100 },
    });
    const updated = (await load()).ingredients[0]!;
    expect(updated).toMatchObject({ itemName: 'Bột sữa béo', runsOutOn: MONDAY, shortage: creamer.needed - 100 });
    expectError(await staff.get(`/api/insights/forecast?branchId=${branchId}`), 403, 'FORBIDDEN');
  });

  it('xếp nhóm món theo mức bán và lãi mỗi phần', async () => {
    const menu: MenuInsight = (
      await manager.get(`/api/insights/menu?branchId=${branchId}&from=2026-11-28&to=2026-12-27`).expect(200)
    ).body;
    const classes = Object.fromEntries(menu.items.map(({ productName, menuClass }) => [productName, menuClass]));
    expect(classes).toEqual({ 'Trà sữa trân châu': 'STAR', 'Cà phê sữa đá': 'PLOWHORSE', 'Bánh tiramisu': 'PUZZLE' });
  });

  it('gợi ý số người theo giờ cao điểm của từng ca', async () => {
    const load = async (rate: number): Promise<StaffingInsight> =>
      (
        await manager
          .get(`/api/insights/staffing?branchId=${branchId}&weekStart=${MONDAY}&ordersPerStaffHour=${rate}`)
          .expect(200)
      ).body;
    const [morning, afternoon] = (await load(1)).shifts;
    expect(morning).toMatchObject({ peakHour: '12:00', peakOrders: 2, suggested: 2, assigned: 0, level: 'UNDER' });
    expect(afternoon).toMatchObject({ peakOrders: 0, suggested: 1 });
    expect((await load(8)).shifts[0]!.suggested).toBe(1);
  });

  it('cảnh báo doanh thu giảm và thiếu tiền quỹ, không báo khi bình thường', async () => {
    const load = async (): Promise<Anomaly[]> =>
      (await manager.get(`/api/insights/anomalies?branchId=${branchId}`).expect(200)).body;
    expect(await load()).toEqual([]);
    setStoreTime(addDays(MONDAY, 1), '09:00');
    await prisma.cashSession.updateMany({
      where: { cashierId: staffId },
      data: { status: 'CLOSED', openKey: null, expectedCash: 900_000, countedCash: 500_000, closedAt: new Date() },
    });
    const anomalies = await load();
    expect(anomalies.map(({ kind, severity }) => `${kind}:${severity}`).sort()).toEqual([
      'CASH_SHORTAGE:CRITICAL',
      'REVENUE_DROP:CRITICAL',
    ]);
  });
});
