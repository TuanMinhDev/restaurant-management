import {
  type BranchProduct,
  type MenuItem,
  type OptionGroup,
  type Product,
  getStoreTime,
  isWithinTimeRange,
} from '@restaurant/shared';
import type { Prisma } from '../../generated/prisma/client';

export const optionGroupInclude = {
  optionGroups: { orderBy: { sortOrder: 'asc' }, include: { options: { orderBy: { sortOrder: 'asc' } } } },
} satisfies Prisma.ProductInclude;

export const productInclude = { ...optionGroupInclude, category: true } satisfies Prisma.ProductInclude;

type OptionGroupRecord = Prisma.OptionGroupGetPayload<{ include: { options: true } }>;
type ProductRecord = Prisma.ProductGetPayload<{ include: typeof productInclude }>;
type MenuRecord = Prisma.ProductGetPayload<{ include: typeof optionGroupInclude & { branches: true } }>;
type BranchMenuRecord = Prisma.ProductGetPayload<{ include: { category: true; branches: true } }>;

const NOTHING_SOLD_OUT = new Set<string>();

export const toOptionGroup = (group: OptionGroupRecord, soldOut = NOTHING_SOLD_OUT): OptionGroup => ({
  id: group.id,
  name: group.name,
  minSelect: group.minSelect,
  maxSelect: group.maxSelect,
  options: group.options.map(({ id, name, extraPrice }) => ({
    id,
    name,
    extraPrice,
    isAvailable: !soldOut.has(name),
  })),
});

export const isSellable = (product: Omit<MenuRecord, 'optionGroups'>) =>
  (product.branches[0]?.isAvailable ?? true) &&
  isWithinTimeRange(getStoreTime(), product.availableFrom, product.availableTo);

export const getBranchPrice = (product: Pick<MenuRecord, 'basePrice' | 'branches'>) =>
  product.branches[0]?.price ?? product.basePrice;

const toCommonFields = (product: Omit<MenuRecord, 'branches'>, soldOut = NOTHING_SOLD_OUT) => ({
  id: product.id,
  name: product.name,
  description: product.description,
  imageUrl: product.imageUrl,
  label: product.label,
  availableFrom: product.availableFrom,
  availableTo: product.availableTo,
  optionGroups: product.optionGroups.map((group) => toOptionGroup(group, soldOut)),
});

const canFill = ({ minSelect, options }: OptionGroup) =>
  options.filter(({ isAvailable }) => isAvailable).length >= minSelect;

export function toMenuItem(product: MenuRecord, soldOut: Set<string>): MenuItem {
  const fields = toCommonFields(product, soldOut);
  return {
    ...fields,
    price: getBranchPrice(product),
    isAvailable: isSellable(product) && fields.optionGroups.every(canFill),
  };
}

export const toProduct = (product: ProductRecord): Product => ({
  ...toCommonFields(product),
  categoryId: product.categoryId,
  categoryName: product.category.name,
  basePrice: product.basePrice,
  status: product.status,
  sortOrder: product.sortOrder,
});

export const toBranchProduct = (product: BranchMenuRecord): BranchProduct => ({
  productId: product.id,
  name: product.name,
  categoryName: product.category.name,
  basePrice: product.basePrice,
  branchPrice: product.branches[0]?.price ?? null,
  isAvailable: product.branches[0]?.isAvailable ?? true,
});
