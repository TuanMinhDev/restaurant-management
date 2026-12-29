import type { Category, categorySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { badRequest, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { signalMenuChanged } from '../sync/signal.service';
import { recordAudit } from '../audit/audit.service';

type CategoryInput = z.output<typeof categorySchema>;

function rethrowDuplicate(error: unknown): never {
  if (isUniqueViolation(error)) throw invalidField('name', 'Tên danh mục đã tồn tại');
  throw error;
}

async function getCategory(id: number) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!category) throw notFound('Không tìm thấy danh mục');
  return category;
}

export async function listCategories(): Promise<Category[]> {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  return categories.map(({ id, name, sortOrder, isActive, isDrink, _count }) => ({
    id,
    name,
    sortOrder,
    isActive,
    isDrink,
    productCount: _count.products,
  }));
}

export async function createCategory(auth: AuthContext, input: CategoryInput) {
  try {
    const { id } = await prisma.category.create({ data: input });
    await recordAudit(prisma, auth, { action: 'category.create', entity: 'category', entityId: id, after: input });
    await signalMenuChanged();
    return { id };
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updateCategory(auth: AuthContext, id: number, input: CategoryInput) {
  const { name, sortOrder, isActive, isDrink } = await getCategory(id);
  try {
    await prisma.category.update({ where: { id }, data: input });
  } catch (error) {
    rethrowDuplicate(error);
  }
  await recordAudit(prisma, auth, {
    action: 'category.update',
    entity: 'category',
    entityId: id,
    before: { name, sortOrder, isActive, isDrink },
    after: input,
  });
  await signalMenuChanged();
}

export async function deleteCategory(auth: AuthContext, id: number) {
  const { name, _count } = await getCategory(id);
  if (_count.products) throw badRequest('Danh mục còn món, hãy chuyển món sang danh mục khác trước');
  await prisma.category.delete({ where: { id } });
  await recordAudit(prisma, auth, { action: 'category.delete', entity: 'category', entityId: id, before: { name } });
  await signalMenuChanged();
}
