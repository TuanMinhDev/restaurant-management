import supertest from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import { type Agent, PHONES, app, expectError, findMenuItem, getBranchId, loginAs } from './helpers/client';

describe('món yêu thích của khách', () => {
  let customer: Agent;
  let juiceId: number;
  let cakeId: number;

  beforeAll(async () => {
    customer = await loginAs(PHONES.customer);
    const branchId = await getBranchId('Q1');
    juiceId = (await findMenuItem(branchId, 'Nước ép cam tươi')).id;
    cakeId = (await findMenuItem(branchId, 'Bánh tiramisu')).id;
    await prisma.favoriteProduct.deleteMany();
  });

  it('lưu món yêu thích, lưu lại lần nữa không tạo trùng, món mới lưu đứng trước', async () => {
    await customer.put(`/api/favorites/${juiceId}`).expect(204);
    await customer.put(`/api/favorites/${juiceId}`).expect(204);
    await customer.put(`/api/favorites/${cakeId}`).expect(204);

    const { body } = await customer.get('/api/favorites').expect(200);
    expect(body).toHaveLength(2);
    expect(body).toEqual(expect.arrayContaining([juiceId, cakeId]));
  });

  it('bỏ yêu thích thì món biến mất khỏi danh sách, bỏ lần nữa không báo lỗi', async () => {
    await customer.delete(`/api/favorites/${juiceId}`).expect(204);
    await customer.delete(`/api/favorites/${juiceId}`).expect(204);

    expect((await customer.get('/api/favorites').expect(200)).body).toEqual([cakeId]);
  });

  it('danh sách của mỗi người là riêng', async () => {
    const staff = await loginAs(PHONES.staff);

    expect((await staff.get('/api/favorites').expect(200)).body).toEqual([]);
  });

  it('món không tồn tại thì báo không tìm thấy, chưa đăng nhập thì bị từ chối', async () => {
    expectError(await customer.put('/api/favorites/99999999'), 404, 'NOT_FOUND');
    expectError(await supertest(app).get('/api/favorites'), 401, 'UNAUTHORIZED');
  });
});
