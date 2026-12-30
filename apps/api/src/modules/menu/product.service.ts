import type { PriceChange, productQuerySchema, productSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { signalMenuChanged } from '../sync/signal.service';
import { recordAudit } from '../audit/audit.service';
import { releaseImage } from '../uploads/image.service';
import { productInclude, toProduct } from './menu.mapper';

type ProductInput = z.output<typeof productSchema>;
type OptionGroupsInput = ProductInput['optionGroups'];

const PRICE_HISTORY_LIMIT = 50;

const toOptionGroupData = (groups: OptionGroupsInput) =>
  groups.map(({ options, ...group }, groupIndex) => ({
    ...group,
    sortOrder: groupIndex,
    options: { create: options.map((option, optionIndex) => ({ ...option, sortOrder: optionIndex })) },
  }));

const toComparable = (groups: OptionGroupsInput) =>
  JSON.stringify(
    groups.map(({ name, minSelect, maxSelect, options }) => [
      name,
      minSelect,
      maxSelect,
      options.map((option) => [option.name, option.extraPrice]),
    ]),
  );

async function assertCategoryExists(db: DbClient, id: number) {
  if (!(await db.category.count({ where: { id } }))) throw invalidField('categoryId', 'Danh mục không tồn tại');
}

export async function listProducts(query: z.output<typeof productQuerySchema>) {
  const where = { categoryId: query.categoryId, ...(query.search && { name: { contains: query.search } }) };
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { id: 'asc' }],
      ...toPageArgs(query),
    }),
    prisma.product.count({ where }),
  ]);
  return toPaginated(products.map(toProduct), total, query);
}

export async function createProduct(auth: AuthContext, { optionGroups, ...input }: ProductInput) {
  const product = await prisma.$transaction(async (tx) => {
    await assertCategoryExists(tx, input.categoryId);
    const created = toProduct(
      await tx.product.create({
        data: { ...input, optionGroups: { create: toOptionGroupData(optionGroups) } },
        include: productInclude,
      }),
    );
    await recordAudit(tx, auth, { action: 'product.create', entity: 'product', entityId: created.id, after: created });
    return created;
  });
  await signalMenuChanged();
  return product;
}

export async function updateProduct(auth: AuthContext, id: number, { optionGroups, ...input }: ProductInput) {
  const { before, after } = await prisma.$transaction(async (tx) => {
    const record = await tx.product.findUnique({ where: { id }, include: productInclude });
    if (!record) throw notFound('Không tìm thấy món');
    await assertCategoryExists(tx, input.categoryId);

    const before = toProduct(record);
    const hasNewOptions = toComparable(before.optionGroups) !== toComparable(optionGroups);
    if (hasNewOptions) await tx.optionGroup.deleteMany({ where: { productId: id } });
    const after = toProduct(
      await tx.product.update({
        where: { id },
        data: { ...input, ...(hasNewOptions && { optionGroups: { create: toOptionGroupData(optionGroups) } }) },
        include: productInclude,
      }),
    );
    if (before.basePrice !== after.basePrice) {
      await tx.priceHistory.create({
        data: { productId: id, oldPrice: before.basePrice, newPrice: after.basePrice, changedById: auth.userId },
      });
    }
    await recordAudit(tx, auth, { action: 'product.update', entity: 'product', entityId: id, before, after });
    return { before, after };
  });
  if (before.imageUrl !== after.imageUrl) await releaseImage(before.imageUrl);
  await signalMenuChanged();
  return after;
}

export async function deleteProduct(auth: AuthContext, id: number) {
  const before = await prisma.$transaction(async (tx) => {
    const record = await tx.product.findUnique({
      where: { id },
      include: { ...productInclude, _count: { select: { orderItems: true, recipes: true } } },
    });
    if (!record) throw notFound('Không tìm thấy món');
    if (record._count.orderItems || record._count.recipes) {
      throw conflict('Món đã có đơn hàng hoặc công thức nên không xóa được, hãy chuyển sang Đang ẩn', 'PRODUCT_IN_USE');
    }
    const removed = toProduct(record);
    await tx.priceHistory.deleteMany({ where: { productId: id } });
    await tx.product.delete({ where: { id } });
    await recordAudit(tx, auth, { action: 'product.delete', entity: 'product', entityId: id, before: removed });
    return removed;
  });
  await releaseImage(before.imageUrl);
  await signalMenuChanged();
}

export async function listPriceChanges(auth: AuthContext, productId: number): Promise<PriceChange[]> {
  const changes = await prisma.priceHistory.findMany({
    where: {
      productId,
      ...(!auth.hasAllBranches && { OR: [{ branchId: null }, { branchId: { in: auth.branchIds } }] }),
    },
    include: { branch: { select: { name: true } }, changedBy: { select: { fullName: true } } },
    orderBy: { id: 'desc' },
    take: PRICE_HISTORY_LIMIT,
  });
  return changes.map(({ id, branch, oldPrice, newPrice, changedBy, createdAt }) => ({
    id,
    branchName: branch?.name ?? null,
    oldPrice,
    newPrice,
    changedBy: changedBy.fullName,
    createdAt: createdAt.toISOString(),
  }));
}
