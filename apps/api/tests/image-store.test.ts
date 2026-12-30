import type { Product, ProductInput } from '@restaurant/shared';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/database';
import { type Agent, PHONES, expectError, loginAs } from './helpers/client';

const toUrl = (name: string) => `https://res.cloudinary.com/demo/image/upload/v1/drink-shop/${name}.webp`;

describe('kho ảnh đi theo việc thêm, sửa, xóa món', () => {
  let admin: Agent;
  let categoryId: number;
  let request: ReturnType<typeof vi.fn<typeof fetch>>;

  const buildProduct = (name: string, imageUrl: string | null): ProductInput => ({
    categoryId,
    name,
    description: '',
    imageUrl,
    basePrice: 30_000,
    label: null,
    status: 'ACTIVE',
    sortOrder: 0,
    availableFrom: '',
    availableTo: '',
    optionGroups: [],
  });

  const createProduct = async (name: string, imageUrl: string | null) =>
    (await admin.post('/api/menu/products').send(buildProduct(name, imageUrl)).expect(201)).body as Product;

  const getDestroyedIds = () =>
    request.mock.calls
      .filter(([target]) => String(target).endsWith('/image/destroy'))
      .map(([, init]) => (init?.body as FormData).get('public_id'));

  beforeAll(async () => {
    admin = await loginAs(PHONES.admin);
    categoryId = (await prisma.category.findFirstOrThrow()).id;
  });

  const stubCloudinary = () => {
    request = vi.fn<typeof fetch>(async () => Response.json({ result: 'ok' }));
    vi.stubGlobal('fetch', request);
  };

  afterEach(() => vi.unstubAllGlobals());

  it('đổi ảnh của món thì ảnh cũ bị xóa khỏi kho', async () => {
    const product = await createProduct('Trà thử đổi ảnh', toUrl('old'));
    stubCloudinary();
    const { body } = await admin
      .put(`/api/menu/products/${product.id}`)
      .send(buildProduct(product.name, toUrl('new')))
      .expect(200);

    expect(body.imageUrl).toBe(toUrl('new'));
    expect(getDestroyedIds()).toEqual(['drink-shop/old']);
  });

  it('ảnh còn món khác dùng thì giữ lại trong kho', async () => {
    const first = await createProduct('Trà thử chung ảnh 1', toUrl('shared'));
    await createProduct('Trà thử chung ảnh 2', toUrl('shared'));
    stubCloudinary();
    await admin.put(`/api/menu/products/${first.id}`).send(buildProduct(first.name, null)).expect(200);

    expect(getDestroyedIds()).toEqual([]);
  });

  it('xóa món chưa bán thì xóa luôn ảnh trong kho', async () => {
    const product = await createProduct('Trà thử xóa', toUrl('removed'));
    stubCloudinary();
    await admin.delete(`/api/menu/products/${product.id}`).expect(204);

    expect(await prisma.product.count({ where: { id: product.id } })).toBe(0);
    expect(getDestroyedIds()).toEqual(['drink-shop/removed']);
  });

  it('món đã có công thức hoặc đơn hàng thì không xóa được và ảnh còn nguyên', async () => {
    const used = await prisma.product.findFirstOrThrow({ where: { recipes: { some: {} } } });
    stubCloudinary();
    const response = await admin.delete(`/api/menu/products/${used.id}`);

    expectError(response, 409, 'PRODUCT_IN_USE');
    expect(getDestroyedIds()).toEqual([]);
  });

  it('ảnh tải lên rồi bỏ không lưu thì được dọn, ảnh ngoài kho và ảnh bìa của quán thì không đụng tới', async () => {
    await createProduct('Trà thử đang dùng ảnh', toUrl('in-use'));
    stubCloudinary();
    const orphan = await admin
      .post('/api/uploads/images/release')
      .send({ url: toUrl('orphan') })
      .expect(200);
    const inUse = await admin
      .post('/api/uploads/images/release')
      .send({ url: toUrl('in-use') })
      .expect(200);
    const foreign = await admin
      .post('/api/uploads/images/release')
      .send({ url: 'https://res.cloudinary.com/other/image/upload/v1/drink-shop/x.webp' })
      .expect(200);
    const brand = await admin
      .post('/api/uploads/images/release')
      .send({ url: toUrl('brand/hero') })
      .expect(200);

    expect([orphan.body.isRemoved, inUse.body.isRemoved, foreign.body.isRemoved]).toEqual([true, false, false]);
    expect(brand.body.isRemoved).toBe(false);
    expect(getDestroyedIds()).toEqual(['drink-shop/orphan']);
  });

  it('khách và nhân viên không có quyền quản lý thực đơn thì không xóa được món hay ảnh', async () => {
    const staff = await loginAs(PHONES.staff);
    const product = await createProduct('Trà thử quyền', null);

    expectError(await staff.delete(`/api/menu/products/${product.id}`), 403, 'FORBIDDEN');
    expectError(await staff.post('/api/uploads/images/release').send({ url: toUrl('any') }), 403, 'FORBIDDEN');
  });
});
