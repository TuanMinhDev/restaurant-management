import type { BranchOffer, branchOfferSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { AppError } from '../../lib/app-error';
import { optionGroupInclude } from '../menu/menu.mapper';
import { type PricedProduct, priceItem } from './order.pricing';

type OfferItem = z.output<typeof branchOfferSchema>['items'][number];

function getLineTotal(product: PricedProduct | undefined, item: OfferItem, soldOut: Set<string>) {
  try {
    return priceItem(product, item, soldOut).lineTotal;
  } catch (error) {
    if (error instanceof AppError) return null;
    throw error;
  }
}

export async function listBranchOffers(items: OfferItem[]): Promise<BranchOffer[]> {
  const [branches, products, soldOutOptions] = await Promise.all([
    prisma.branch.findMany({ where: { status: 'ACTIVE' }, select: { id: true }, orderBy: { id: 'asc' } }),
    prisma.product.findMany({
      where: {
        id: { in: [...new Set(items.map(({ productId }) => productId))] },
        status: 'ACTIVE',
        category: { isActive: true },
      },
      include: { ...optionGroupInclude, branches: true },
    }),
    prisma.branchSoldOutOption.findMany({ select: { branchId: true, optionName: true } }),
  ]);

  return branches.map(({ id: branchId }) => {
    const soldOut = new Set(
      soldOutOptions.filter((option) => option.branchId === branchId).map(({ optionName }) => optionName),
    );
    const branchProducts = new Map(
      products.map((product) => [
        product.id,
        { ...product, branches: product.branches.filter((record) => record.branchId === branchId) },
      ]),
    );
    const totals = items.map((item) => getLineTotal(branchProducts.get(item.productId), item, soldOut));
    return {
      branchId,
      subtotal: totals.reduce<number>((sum, total) => sum + (total ?? 0), 0),
      missingIndexes: totals.flatMap((total, index) => (total === null ? [index] : [])),
    };
  });
}
