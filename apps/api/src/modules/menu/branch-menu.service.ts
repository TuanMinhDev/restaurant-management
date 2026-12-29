import type { BranchProduct, MenuCategory } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import { notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { emitMenuChanged } from '../../realtime/gateway';
import { recordAudit } from '../audit/audit.service';
import { getActiveBranch } from '../branches/branch.service';
import { optionGroupInclude, toBranchProduct, toMenuItem } from './menu.mapper';
import { findSoldOutOptions } from './option.service';

export async function getMenu(branchId: number): Promise<MenuCategory[]> {
  await getActiveBranch(prisma, branchId);
  const soldOut = await findSoldOutOptions(prisma, branchId);
  const categories = await prisma.category.findMany({
    where: { isActive: true, products: { some: { status: 'ACTIVE' } } },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: {
      products: {
        where: { status: 'ACTIVE' },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        include: { ...optionGroupInclude, branches: { where: { branchId } } },
      },
    },
  });
  return categories.map(({ id, name, products }) => ({
    id,
    name,
    products: products.map((product) => toMenuItem(product, soldOut)),
  }));
}

export async function listBranchProducts(auth: AuthContext, branchId: number): Promise<BranchProduct[]> {
  assertBranchAccess(auth, branchId);
  const products = await prisma.product.findMany({
    where: { status: 'ACTIVE' },
    include: { category: true, branches: { where: { branchId } } },
    orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { id: 'asc' }],
  });
  return products.map(toBranchProduct);
}

async function getBranchProduct(db: DbClient, branchId: number, productId: number) {
  const product = await db.product.findUnique({
    where: { id: productId },
    include: { category: true, branches: { where: { branchId } } },
  });
  if (!product || !(await db.branch.count({ where: { id: branchId } }))) throw notFound('Không tìm thấy món');
  return toBranchProduct(product);
}

export async function setBranchPrice(auth: AuthContext, branchId: number, productId: number, price: number | null) {
  assertBranchAccess(auth, branchId);
  await prisma.$transaction(async (tx) => {
    const { branchPrice } = await getBranchProduct(tx, branchId, productId);
    if (branchPrice === price) return;
    await tx.branchProduct.upsert({
      where: { branchId_productId: { branchId, productId } },
      create: { branchId, productId, price },
      update: { price },
    });
    await tx.priceHistory.create({
      data: { productId, branchId, oldPrice: branchPrice, newPrice: price, changedById: auth.userId },
    });
    await recordAudit(tx, auth, {
      action: 'product.branch_price',
      entity: 'product',
      entityId: productId,
      before: { branchId, price: branchPrice },
      after: { branchId, price },
    });
  });
  emitMenuChanged({ branchId });
}

export async function setAvailability(auth: AuthContext, branchId: number, productId: number, isAvailable: boolean) {
  assertBranchAccess(auth, branchId);
  await prisma.$transaction(async (tx) => {
    const before = await getBranchProduct(tx, branchId, productId);
    if (before.isAvailable === isAvailable) return;
    await tx.branchProduct.upsert({
      where: { branchId_productId: { branchId, productId } },
      create: { branchId, productId, isAvailable },
      update: { isAvailable },
    });
    await recordAudit(tx, auth, {
      action: isAvailable ? 'product.available' : 'product.sold_out',
      entity: 'product',
      entityId: productId,
      before: { branchId, isAvailable: before.isAvailable },
      after: { branchId, isAvailable },
    });
  });
  emitMenuChanged({ branchId });
}
