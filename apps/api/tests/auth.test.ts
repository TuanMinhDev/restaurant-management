import supertest from 'supertest';
import { describe, expect, it } from 'vitest';
import { PHONES, app, expectError, loginAs } from './helpers/client';

describe('đăng nhập và tài khoản', () => {
  it('đăng ký tạo khách hàng không có quyền vận hành', async () => {
    const agent = supertest.agent(app);
    await agent
      .post('/api/auth/register')
      .send({
        fullName: 'Khách mới',
        phone: '0911 222 333',
        email: 'Khach.Moi@example.com',
        password: 'matkhau123',
        confirmPassword: 'matkhau123',
        roles: ['ADMIN'],
      })
      .expect(204);
    const { body } = await agent.get('/api/auth/me').expect(200);
    expect(body).toMatchObject({
      phone: '0911222333',
      email: 'khach.moi@example.com',
      roles: ['CUSTOMER'],
      permissions: [],
      hasAllBranches: false,
    });
    expect(body.passwordHash).toBeUndefined();
    expectError(await agent.get('/api/orders'), 403, 'FORBIDDEN');
  });

  it('không cho đăng ký trùng số điện thoại', async () => {
    const response = await supertest(app).post('/api/auth/register').send({
      fullName: 'Trùng số',
      phone: PHONES.customer,
      email: 'trung.so@example.com',
      password: 'matkhau123',
      confirmPassword: 'matkhau123',
    });
    expectError(response, 422, 'VALIDATION_ERROR');
    expect(response.body.fields.phone).toBeTruthy();
  });

  it('báo cùng một lỗi khi sai số hoặc sai mật khẩu', async () => {
    const wrongPassword = await supertest(app)
      .post('/api/auth/login')
      .send({ phone: PHONES.customer, password: 'sai12345' });
    const wrongPhone = await supertest(app).post('/api/auth/login').send({ phone: '0999999999', password: 'sai12345' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPhone.body).toEqual(wrongPassword.body);
  });

  it('đăng xuất làm phiên cũ mất hiệu lực', async () => {
    const response = await supertest(app)
      .post('/api/auth/login')
      .send({ phone: PHONES.customer, password: 'OnlyForTests@1' });
    const cookie = response.headers['set-cookie']![0]!;
    expect(cookie).toContain('HttpOnly');
    await supertest(app).post('/api/auth/logout').set('Cookie', cookie).expect(204);
    const { body } = await supertest(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    expect(body).toBeNull();
  });

  it('chặn yêu cầu ghi từ trang web khác', async () => {
    const agent = await loginAs(PHONES.customer);
    const response = await agent.post('/api/auth/logout').set('Origin', 'https://evil.example');
    expectError(response, 403, 'FORBIDDEN');
  });

  it('khóa tạm khi thử mật khẩu quá nhiều lần', async () => {
    const attempt = () => supertest(app).post('/api/auth/login').send({ phone: '0988888888', password: 'sai12345' });
    for (let index = 0; index < 8; index += 1) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});
