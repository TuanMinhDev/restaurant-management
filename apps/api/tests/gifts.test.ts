import type { CurrentUser, LoyaltySummary, Voucher } from '@restaurant/shared';
import supertest from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database';
import {
  type Agent,
  PHONES,
  app,
  cookAll,
  expectError,
  getBranchId,
  getOrder,
  loginAs,
  placeOrder,
  setStatus,
} from './helpers/client';
import { getUserId } from './helpers/workforce';

const ACCOUNT = {
  fullName: 'Khách sinh nhật',
  phone: '0911555666',
  email: 'sinh.nhat@example.com',
  password: 'matkhau123',
  confirmPassword: 'matkhau123',
};

describe('đăng ký, hồ sơ riêng tư, quà sinh nhật và thẻ tích cốc', () => {
  let manager: Agent;
  let staff: Agent;
  let kitchen: Agent;
  let customer: Agent;
  let branchId: number;
  let customerId: number;

  const register = (overrides: Record<string, unknown>) =>
    supertest(app)
      .post('/api/auth/register')
      .send({ ...ACCOUNT, ...overrides });
  const getMe = async (agent: Agent): Promise<CurrentUser> => (await agent.get('/api/auth/me').expect(200)).body;
  const getVouchers = async (agent: Agent): Promise<Voucher[]> =>
    (await agent.get('/api/promotions/vouchers/mine').expect(200)).body;
  const getLoyalty = async (): Promise<LoyaltySummary> =>
    (await customer.get('/api/promotions/loyalty/mine').expect(200)).body;

  async function complete(id: number) {
    await setStatus(staff, id, 'CONFIRMED').expect(204);
    await cookAll(kitchen, await getOrder(staff, id));
    await staff.post(`/api/payments/orders/${id}/confirm`).send({ method: 'CASH', reference: null }).expect(204);
    for (const status of ['PACKING', 'READY', 'COMPLETED']) await setStatus(staff, id, status).expect(204);
  }

  beforeAll(async () => {
    [manager, staff, kitchen, customer] = (await Promise.all(
      [PHONES.manager, PHONES.staff, PHONES.kitchen, PHONES.customer].map((phone) => loginAs(phone)),
    )) as [Agent, Agent, Agent, Agent];
    branchId = await getBranchId('Q1');
    customerId = await getUserId(PHONES.customer);
  });

  it('đăng ký cần email hợp lệ, mật khẩu nhập lại phải khớp, email không được trùng', async () => {
    const missingEmail = await register({ email: undefined });
    expectError(missingEmail, 422, 'VALIDATION_ERROR');
    expect(missingEmail.body.fields.email).toBeTruthy();
    const mismatch = await register({ confirmPassword: 'matkhau124' });
    expectError(mismatch, 422, 'VALIDATION_ERROR');
    expect(mismatch.body.fields.confirmPassword).toBeTruthy();
    await register({}).expect(204);
    const duplicate = await register({ phone: '0911555777' });
    expectError(duplicate, 422, 'VALIDATION_ERROR');
    expect(duplicate.body.fields.email).toBeTruthy();
  });

  it('hồ sơ lưu giới tính và ngày sinh, ngày sinh chỉ đặt được một lần', async () => {
    const agent = await loginAs(ACCOUNT.phone, ACCOUNT.password);
    const profile = { fullName: ACCOUNT.fullName, email: ACCOUNT.email };
    expectError(await agent.put('/api/auth/me').send({ ...profile, birthday: '2999-01-01' }), 422, 'VALIDATION_ERROR');
    await agent
      .put('/api/auth/me')
      .send({ ...profile, gender: 'FEMALE', birthday: '1998-03-14' })
      .expect(204);
    expect(await getMe(agent)).toMatchObject({ gender: 'FEMALE', birthday: '1998-03-14' });
    const changed = await agent.put('/api/auth/me').send({ ...profile, gender: 'OTHER', birthday: '1998-12-14' });
    expectError(changed, 422, 'VALIDATION_ERROR');
    await agent
      .put('/api/auth/me')
      .send({ ...profile, gender: 'OTHER', birthday: null })
      .expect(204);
    expect(await getMe(agent)).toMatchObject({ gender: 'OTHER', birthday: '1998-03-14' });
    expect((await getVouchers(agent)).some(({ code }) => code.startsWith('SN'))).toBe(false);
  });

  it('trong tháng sinh nhật khách nhận đúng một mã quà mỗi năm', async () => {
    const profile = { fullName: 'Khách dùng thử', email: null, gender: 'MALE', birthday: '1995-12-30' };
    await customer.put('/api/auth/me').send(profile).expect(204);
    await Promise.all([getVouchers(customer), getVouchers(customer), getLoyalty()]);
    const gifts = (await getVouchers(customer)).filter(({ code }) => code.startsWith('SN'));
    expect(gifts).toHaveLength(1);
    expect(gifts[0]).toMatchObject({ kind: 'PERCENT', value: 50, maxDiscount: 40_000, endsOn: '2026-12-31' });
  });

  it('mua đủ 10 cốc được tặng mã 1 cốc, bánh không tính, hoàn tiền thì trừ lại số cốc', async () => {
    await prisma.customerProfile.upsert({
      where: { userId: customerId },
      create: { userId: customerId, stamps: 9 },
      update: { stamps: 9 },
    });
    const id = await placeOrder(customer, branchId);
    expect((await getLoyalty()).stamps).toBe(9);
    await complete(id);
    expect((await getLoyalty()).stamps).toBe(1);
    const cups = (await getVouchers(customer)).filter(({ code }) => code.startsWith('COC'));
    expect(cups).toHaveLength(1);
    expect(cups[0]).toMatchObject({ kind: 'AMOUNT', value: 45_000, endsOn: '2027-01-25' });
    await manager.post(`/api/payments/orders/${id}/refund`).send({ reason: 'Khách trả lại' }).expect(204);
    expect((await getLoyalty()).stamps).toBe(0);
  });
});
