import supertest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/database';
import { DEMO_PASSWORD, PHONES, app, expectError } from './helpers/client';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

type Cookies = Record<string, string>;

function readCookies(response: supertest.Response): Cookies {
  const values = (response.headers['set-cookie'] ?? []) as unknown as string[];
  return Object.fromEntries(values.map((value) => value.split(';')[0]!.split('=') as [string, string]));
}

const toHeader = (cookies: Cookies) =>
  Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');

const passTime = (duration: number) => vi.setSystemTime(Date.now() + duration);
const getMe = (cookies: Cookies) => supertest(app).get('/api/auth/me').set('Cookie', toHeader(cookies));
const refresh = (cookies: Cookies) => supertest(app).post('/api/auth/refresh').set('Cookie', toHeader(cookies));

describe('access token và refresh token', () => {
  let startedAt: number;
  let cookies: Cookies;

  beforeEach(async () => {
    startedAt = Date.now();
    await prisma.rateLimit.deleteMany();
    const response = await supertest(app)
      .post('/api/auth/login')
      .send({ phone: PHONES.customer, password: DEMO_PASSWORD })
      .expect(204);
    cookies = readCookies(response);
    const values = response.headers['set-cookie'] as unknown as string[];
    expect(values.every((value) => value.includes('HttpOnly') && value.includes(`Max-Age=${(7 * DAY) / 1000}`))).toBe(
      true,
    );
    expect(values.find((value) => value.startsWith('refresh_token'))).toContain('Path=/api/auth');
  });

  afterEach(() => {
    vi.setSystemTime(startedAt);
  });

  it('access token hết hạn sau 15 phút, đổi bằng refresh token thì dùng tiếp', async () => {
    passTime(14 * MINUTE);
    expect((await getMe(cookies)).status).toBe(200);
    passTime(2 * MINUTE);
    expectError(await getMe(cookies), 401, 'ACCESS_TOKEN_EXPIRED');
    const renewed = readCookies(await refresh(cookies).expect(204));
    expect(renewed.access_token).not.toBe(cookies.access_token);
    expect(renewed.refresh_token).not.toBe(cookies.refresh_token);
    expect((await getMe(renewed)).body.phone).toBe(PHONES.customer);
  });

  it('refresh token có hạn 7 ngày, mỗi lần đổi được tính lại từ đầu', async () => {
    passTime(6 * DAY);
    const renewed = readCookies(await refresh(cookies).expect(204));
    passTime(6 * DAY);
    const again = readCookies(await refresh(renewed).expect(204));
    passTime(7 * DAY + MINUTE);
    const expired = await refresh(again);
    expectError(expired, 401, 'UNAUTHORIZED');
    expect(readCookies(expired)).toEqual({ access_token: '', refresh_token: '' });
  });

  it('nhiều tab cùng đổi một lúc không làm mất phiên, chỉ một tab nhận token mới', async () => {
    const responses = await Promise.all([1, 2, 3].map(() => refresh(cookies)));
    expect(responses.map(({ status }) => status)).toEqual([204, 204, 204]);
    const issued = responses.map(readCookies).filter(({ access_token }) => access_token);
    expect(issued).toHaveLength(1);
    expect((await getMe(issued[0]!)).body.phone).toBe(PHONES.customer);
  });

  it('dùng lại refresh token cũ sau khi đã đổi thì cả phiên bị hủy', async () => {
    const renewed = readCookies(await refresh(cookies).expect(204));
    passTime(MINUTE);
    expectError(await refresh(cookies), 401, 'UNAUTHORIZED');
    expectError(await refresh(renewed), 401, 'UNAUTHORIZED');
    expectError(await getMe(renewed), 401, 'ACCESS_TOKEN_EXPIRED');
  });

  it('đăng xuất khi access token đã hết hạn vẫn hủy được phiên', async () => {
    passTime(20 * MINUTE);
    await supertest(app).post('/api/auth/logout').set('Cookie', toHeader(cookies)).expect(204);
    expectError(await refresh(cookies), 401, 'UNAUTHORIZED');
  });

  it('không lưu token gốc trong database, tài khoản bị khóa thì không đổi được', async () => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { phone: PHONES.customer },
      include: { sessions: true },
    });
    const stored = JSON.stringify(user.sessions);
    expect(stored).not.toContain(cookies.access_token);
    expect(stored).not.toContain(cookies.refresh_token);
    await prisma.user.update({ where: { id: user.id }, data: { status: 'LOCKED' } });
    expectError(await refresh(cookies), 401, 'UNAUTHORIZED');
    await prisma.user.update({ where: { id: user.id }, data: { status: 'ACTIVE' } });
  });
});
