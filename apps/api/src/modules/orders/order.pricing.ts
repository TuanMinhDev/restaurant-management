import { type orderItemSchema, calculateLineTotal } from '@restaurant/shared';
import type { z } from 'zod';
import type { DbClient } from '../../config/database';
import { conflict } from '../../lib/app-error';
import { getBranchPrice, isSellable, optionGroupInclude } from '../menu/menu.mapper';
import { findSoldOutOptions } from '../menu/option.service';

type OrderItemInput = z.output<typeof orderItemSchema>;

const findProducts = (db: DbClient, branchId: number, productIds: number[]) =>
  db.product.findMany({
    where: { id: { in: productIds }, status: 'ACTIVE', category: { isActive: true } },
    include: { ...optionGroupInclude, branches: { where: { branchId } } },
  });

export type PricedProduct = Awaited<ReturnType<typeof findProducts>>[number];

const menuChanged = (message: string) => conflict(message, 'MENU_CHANGED');

function selectOptions(product: PricedProduct, optionIds: number[], soldOut: Set<string>) {
  const selectedIds = new Set(optionIds);
  const selected = product.optionGroups.flatMap((group) => {
    const options = group.options.filter(({ id }) => selectedIds.has(id));
    if (options.length < group.minSelect || options.length > group.maxSelect) {
      throw menuChanged(`Hãy chọn lại "${group.name}" cho món ${product.name}`);
    }
    const missing = options.find(({ name }) => soldOut.has(name));
    if (missing) throw menuChanged(`${missing.name} hiện đã hết, hãy chọn lại món ${product.name}`);
    return options.map(({ name, extraPrice }) => ({ groupName: group.name, optionName: name, extraPrice }));
  });
  if (selected.length !== selectedIds.size) {
    throw menuChanged(`Lựa chọn của món ${product.name} đã thay đổi, hãy chọn lại món`);
  }
  return selected;
}

export function priceItem(
  product: PricedProduct | undefined,
  { productId, quantity, optionIds, note }: OrderItemInput,
  soldOut: Set<string>,
) {
  if (!product) throw menuChanged('Có món không còn bán, hãy xem lại giỏ hàng');
  if (!isSellable(product)) throw menuChanged(`Món ${product.name} hiện đã hết`);
  const options = selectOptions(product, optionIds, soldOut);
  const unitPrice = getBranchPrice(product);
  const extraPrices = options.map(({ extraPrice }) => extraPrice);
  return {
    productId,
    productName: product.name,
    unitPrice,
    quantity,
    lineTotal: calculateLineTotal(unitPrice, extraPrices, quantity),
    note,
    options: { create: options },
  };
}

export async function priceItems(db: DbClient, branchId: number, items: OrderItemInput[]) {
  const products = await findProducts(db, branchId, [...new Set(items.map(({ productId }) => productId))]);
  const soldOut = await findSoldOutOptions(db, branchId);
  const productsById = new Map(products.map((product) => [product.id, product]));

  return items.map((item) => priceItem(productsById.get(item.productId), item, soldOut));
}
