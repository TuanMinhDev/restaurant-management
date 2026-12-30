import { randomUUID } from 'node:crypto';
import type { MenuCategory, MenuItem, OrderDetail } from '@restaurant/shared';
import supertest from 'supertest';
import { expect } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';

export const DEMO_PASSWORD = 'OnlyForTests@1';
export const PHONES = {
  admin: '0900000001',
  manager: '0900000002',
  staff: '0900000003',
  kitchen: '0900000004',
  customer: '0900000005',
  cashier: '0900000006',
  storekeeper: '0900000007',
};

const NEVER = new Date('2099-01-01T00:00:00Z');

export const app = createApp();
export type Agent = ReturnType<typeof supertest.agent>;

export async function loginAs(phone: string, password = DEMO_PASSWORD): Promise<Agent> {
  const agent = supertest.agent(app);
  const response = await agent.post('/api/auth/login').send({ phone, password }).expect(204);
  const cookies = response.headers['set-cookie'] as unknown as string[];
  agent.jar.setCookies(cookies.map((cookie) => cookie.replace(/; (Max-Age|Expires)=[^;]+/g, '')));
  await prisma.session.updateMany({ where: { user: { phone } }, data: { accessExpiresAt: NEVER } });
  return agent;
}

export const getBranchId = async (code: string) => (await prisma.branch.findUniqueOrThrow({ where: { code } })).id;

export async function findMenuItem(branchId: number, name: string) {
  const { body } = await supertest(app).get(`/api/menu/branches/${branchId}`).expect(200);
  const item = (body as MenuCategory[]).flatMap(({ products }) => products).find((product) => product.name === name);
  if (!item) throw new Error(`Không có món ${name}`);
  return item;
}

export const pickOptions = ({ optionGroups }: MenuItem, ...names: string[]) =>
  names.map((name) => {
    const option = optionGroups.flatMap(({ options }) => options).find((item) => item.name === name);
    if (!option) throw new Error(`Không có lựa chọn ${name}`);
    return option.id;
  });

export async function buildCheckout(branchId: number, overrides: Record<string, unknown> = {}) {
  const juice = await findMenuItem(branchId, 'Nước ép cam tươi');
  const cake = await findMenuItem(branchId, 'Bánh tiramisu');
  return {
    clientRequestId: randomUUID(),
    branchId,
    type: 'PICKUP',
    paymentMethod: 'CASH',
    customerName: 'Khách thử',
    customerPhone: '0900000005',
    deliveryAddress: null,
    note: null,
    items: [
      { productId: juice.id, quantity: 2, optionIds: [], note: null },
      { productId: cake.id, quantity: 1, optionIds: [], note: null },
    ],
    expectedTotal: juice.price * 2 + cake.price,
    ...overrides,
  };
}

export async function placeOrder(agent: Agent, branchId: number, overrides: Record<string, unknown> = {}) {
  const { body } = await agent
    .post('/api/orders')
    .send(await buildCheckout(branchId, overrides))
    .expect(201);
  return body.id as number;
}

export async function getOrder(agent: Agent, id: number): Promise<OrderDetail> {
  return (await agent.get(`/api/orders/${id}`).expect(200)).body;
}

export const setStatus = (agent: Agent, id: number, status: string) =>
  agent.put(`/api/orders/${id}/status`).send({ status });

export async function cookAll(kitchen: Agent, order: OrderDetail) {
  for (const { id } of order.items) {
    await kitchen.put(`/api/kitchen/items/${id}/status`).send({ status: 'COOKING' }).expect(204);
    await kitchen.put(`/api/kitchen/items/${id}/status`).send({ status: 'DONE' }).expect(204);
  }
}

export function expectError(response: supertest.Response, status: number, code: string) {
  expect({ status: response.status, code: response.body.code }).toEqual({ status, code });
}
