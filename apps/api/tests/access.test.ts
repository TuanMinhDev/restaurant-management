import { createHash } from 'node:crypto';
import { type RoleOption, type UserSummary, productSchema } from '@restaurant/shared';
import supertest from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/database';
import {
  type Agent,
  DEMO_PASSWORD,
  PHONES,
  app,
  expectError,
  getBranchId,
  loginAs,
  placeOrder,
  setStatus,
} from './helpers/client';

describe('phân quyền theo vai trò và chi nhánh', () => {
  let admin: Agent;
  let manager: Agent;
  let roles: Record<string, number>;
  let first: number;
  let second: number;

  beforeAll(async () => {
    [admin, manager] = [await loginAs(PHONES.admin), await loginAs(PHONES.manager)];
    [first, second] = [await getBranchId('Q1'), await getBranchId('TD')];
    const { body } = await admin.get('/api/roles/options').expect(200);
    roles = Object.fromEntries((body as RoleOption[]).map(({ code, id }) => [code, id]));
  });

  const buildUser = (phone: string, role: string, branchIds: number[]) => ({
    fullName: 'Nhân sự thử',
    phone,
    email: null,
    password: DEMO_PASSWORD,
    roleIds: [roles[role]],
    branchIds,
  });

  it('chưa đăng nhập thì không vào được dữ liệu vận hành', async () => {
    for (const url of ['/api/orders', '/api/users', '/api/audit-logs', '/api/branches', '/api/notifications']) {
      expectError(await supertest(app).get(url), 401, 'UNAUTHORIZED');
    }
  });

  it('khách không xem được đơn của người khác', async () => {
    const id = await placeOrder(await loginAs(PHONES.customer), first);
    const other = supertest.agent(app);
    await other
      .post('/api/auth/register')
      .send({
        fullName: 'Khách khác',
        phone: '0911000111',
        email: 'khach.khac@example.com',
        password: 'matkhau123',
        confirmPassword: 'matkhau123',
      })
      .expect(204);
    expectError(await other.get(`/api/orders/${id}`), 404, 'NOT_FOUND');
    expectError(await other.post(`/api/orders/${id}/cancel`).send({ reason: 'Phá đơn' }), 404, 'NOT_FOUND');
    expect((await other.get('/api/orders/mine').expect(200)).body.total).toBe(0);
  });

  it('nhân viên chi nhánh này không đụng được đơn chi nhánh khác', async () => {
    const id = await placeOrder(await loginAs(PHONES.customer), second);
    const staff = await loginAs(PHONES.staff);
    expectError(await staff.get(`/api/orders/${id}`), 404, 'NOT_FOUND');
    expectError(await setStatus(staff, id, 'CONFIRMED'), 403, 'FORBIDDEN');
    expectError(await staff.get(`/api/orders?branchId=${second}`), 403, 'FORBIDDEN');
    expectError(await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH' }), 403, 'FORBIDDEN');
    expectError(
      await manager.get(`/api/reports/overview?branchId=${second}&from=2026-12-26&to=2026-12-26`),
      403,
      'FORBIDDEN',
    );
    await setStatus(admin, id, 'CONFIRMED').expect(204);
  });

  it('quản lý chỉ tạo được nhân viên trong chi nhánh của mình', async () => {
    await manager
      .post('/api/users')
      .send(buildUser('0922000001', 'STAFF', [first]))
      .expect(201);
    expectError(await manager.post('/api/users').send(buildUser('0922000002', 'STAFF', [second])), 403, 'FORBIDDEN');
    expectError(await manager.post('/api/users').send(buildUser('0922000003', 'ADMIN', [first])), 403, 'FORBIDDEN');
    expectError(await manager.post('/api/users').send(buildUser('0922000004', 'MANAGER', [first])), 403, 'FORBIDDEN');
    expectError(await manager.post('/api/users').send(buildUser('0922000005', 'STAFF', [])), 422, 'VALIDATION_ERROR');
  });

  it('quản lý không đổi được mật khẩu Admin hay khách', async () => {
    for (const phone of [PHONES.admin, PHONES.customer, PHONES.manager]) {
      const { id } = await prisma.user.findUniqueOrThrow({ where: { phone } });
      const response = await manager.put(`/api/users/${id}/password`).send({ password: 'chiemquyen1' });
      expectError(response, 403, 'FORBIDDEN');
    }
  });

  it('khóa tài khoản làm người đó bị đăng xuất ngay', async () => {
    const { body } = await admin
      .post('/api/users')
      .send(buildUser('0922000006', 'STAFF', [first]))
      .expect(201);
    const staff = await loginAs('0922000006');
    await admin
      .put(`/api/users/${(body as UserSummary).id}/status`)
      .send({ status: 'LOCKED' })
      .expect(204);
    expectError(await staff.get('/api/orders'), 401, 'UNAUTHORIZED');
  });

  it('không thể tự khóa hoặc bỏ Admin cuối cùng', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { phone: PHONES.admin } });
    expectError(await admin.put(`/api/users/${user.id}/status`).send({ status: 'LOCKED' }), 400, 'BAD_REQUEST');
    const demoted = {
      fullName: user.fullName,
      phone: user.phone,
      email: null,
      roleIds: [roles.STAFF],
      branchIds: [first],
    };
    expectError(await admin.put(`/api/users/${user.id}`).send(demoted), 400, 'BAD_REQUEST');
  });

  it('đổi quyền của vai trò có hiệu lực ngay và được ghi nhật ký', async () => {
    const kitchen = await loginAs(PHONES.kitchen);
    await kitchen.get(`/api/kitchen/tickets?branchId=${first}`).expect(200);
    const payload = { name: 'Pha chế', description: null, permissions: ['kitchen.update'] };
    await admin.put(`/api/roles/${roles.KITCHEN}`).send(payload).expect(200);
    expectError(await kitchen.get(`/api/kitchen/tickets?branchId=${first}`), 403, 'FORBIDDEN');
    expectError(await admin.put(`/api/roles/${roles.ADMIN}`).send(payload), 400, 'BAD_REQUEST');
    expectError(await manager.get('/api/roles'), 403, 'FORBIDDEN');
    const { body } = await admin.get('/api/audit-logs?entity=role').expect(200);
    expect(body.items[0]).toMatchObject({ action: 'role.update', actor: 'Admin hệ thống' });
    expect(body.items[0].before.permissions).toContain('kitchen.view');
  });

  it('chỉ nhận tệp ảnh thật', async () => {
    const fake = await admin.post('/api/uploads/images').attach('file', Buffer.from('<script>'), 'a.png');
    expectError(fake, 400, 'BAD_REQUEST');
  });

  it('tải ảnh lên Cloudinary với chữ ký đúng và trả về đường dẫn dùng được cho món', async () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1/test/tra-sua.png';
    const request = vi.fn<typeof fetch>(async () => Response.json({ secure_url: url }));
    vi.stubGlobal('fetch', request);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const uploaded = await admin.post('/api/uploads/images').attach('file', png, 'a.png').expect(201);
    const [target, init] = request.mock.calls[0]!;
    const form = init?.body as FormData;
    const signed = `folder=drink-shop&timestamp=${form.get('timestamp')}test-secret`;
    request.mockImplementation(async () => new Response(null, { status: 401 }));
    const failed = await admin.post('/api/uploads/images').attach('file', png, 'a.png');
    vi.unstubAllGlobals();

    expect(uploaded.body.url).toBe(url);
    expect(target).toBe('https://api.cloudinary.com/v1_1/demo/image/upload');
    expect(form.get('signature')).toBe(createHash('sha1').update(signed).digest('hex'));
    expect(form.has('api_secret')).toBe(false);
    expectError(failed, 502, 'IMAGE_UPLOAD_FAILED');
    expect(productSchema.shape.imageUrl.safeParse(url).success).toBe(true);
    expect(productSchema.shape.imageUrl.safeParse('https://example.com/a.png').success).toBe(false);
  });
});
