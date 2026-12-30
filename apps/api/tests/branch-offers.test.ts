import type { BranchOffer } from '@restaurant/shared';
import supertest from 'supertest';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { app, expectError, findMenuItem, getBranchId, pickOptions } from './helpers/client';

describe('so chi nhánh theo món trong giỏ', () => {
  let first: number;
  let second: number;
  let juiceId: number;
  let cakeId: number;

  const toItem = (productId: number, quantity = 1, optionIds: number[] = []) => ({
    productId,
    quantity,
    optionIds,
    note: null,
  });
  async function getOffers(items: object[]) {
    const { body } = await supertest(app).post('/api/branches/offers').send({ items }).expect(200);
    const offers = body as BranchOffer[];
    return {
      offers,
      first: offers.find((o) => o.branchId === first)!,
      second: offers.find((o) => o.branchId === second)!,
    };
  }

  beforeAll(async () => {
    [first, second] = await Promise.all([getBranchId('Q1'), getBranchId('TD')]);
    juiceId = (await findMenuItem(first, 'Nước ép cam tươi')).id;
    cakeId = (await findMenuItem(first, 'Bánh tiramisu')).id;
  });

  afterEach(async () => {
    await prisma.branchProduct.deleteMany({ where: { branchId: second } });
    await prisma.branchSoldOutOption.deleteMany({ where: { branchId: second } });
    await prisma.branch.update({ where: { id: second }, data: { status: 'ACTIVE' } });
  });

  it('khách chưa đăng nhập xem được, tổng tiền khớp giá trên thực đơn từng chi nhánh', async () => {
    await prisma.branchProduct.create({ data: { branchId: second, productId: juiceId, price: 99_000 } });
    const result = await getOffers([toItem(juiceId, 2), toItem(cakeId)]);
    const juice = await findMenuItem(first, 'Nước ép cam tươi');
    const cake = await findMenuItem(first, 'Bánh tiramisu');
    expect(result.first).toEqual({ branchId: first, subtotal: juice.price * 2 + cake.price, missingIndexes: [] });
    expect(result.second).toEqual({ branchId: second, subtotal: 99_000 * 2 + cake.price, missingIndexes: [] });
  });

  it('món hết ở một chi nhánh chỉ báo thiếu ở chi nhánh đó và không tính tiền món thiếu', async () => {
    await prisma.branchProduct.create({ data: { branchId: second, productId: cakeId, isAvailable: false } });
    const result = await getOffers([toItem(juiceId), toItem(cakeId)]);
    expect(result.first.missingIndexes).toEqual([]);
    expect(result.second).toEqual({
      branchId: second,
      subtotal: (await findMenuItem(second, 'Nước ép cam tươi')).price,
      missingIndexes: [1],
    });
  });

  it('hết lựa chọn thêm hoặc món đã xóa cũng tính là thiếu', async () => {
    const tea = await findMenuItem(first, 'Trà sữa matcha');
    const required = tea.optionGroups.filter(({ minSelect }) => minSelect > 0).map(({ options }) => options[0]!.name);
    const item = toItem(tea.id, 1, pickOptions(tea, ...required));
    await prisma.branchSoldOutOption.create({ data: { branchId: second, optionName: required[0]! } });
    const result = await getOffers([item, toItem(999_999)]);
    expect(result.first.missingIndexes).toEqual([1]);
    expect(result.second.missingIndexes).toEqual([0, 1]);
  });

  it('chi nhánh ngừng hoạt động không xuất hiện, giỏ rỗng bị từ chối', async () => {
    await prisma.branch.update({ where: { id: second }, data: { status: 'INACTIVE' } });
    const { offers } = await getOffers([toItem(juiceId)]);
    expect(offers.map(({ branchId }) => branchId)).not.toContain(second);
    expectError(await supertest(app).post('/api/branches/offers').send({ items: [] }), 422, 'VALIDATION_ERROR');
  });
});
