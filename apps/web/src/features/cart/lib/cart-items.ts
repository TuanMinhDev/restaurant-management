import { type MenuCategory, type MenuItem, type OrderItem, calculateLineTotal } from '@restaurant/shared';

export interface CartItem {
  key: string;
  productId: number;
  productName: string;
  optionIds: number[];
  quantity: number;
  note: string | null;
}

export interface CartLine extends CartItem {
  imageUrl: string | null;
  optionNames: string[];
  lineTotal: number;
  problem: string | null;
}

export const ITEM_NOTE_MAX_LENGTH = 255;

const MAX_QUANTITY = 50;

const buildKey = ({ productId, optionIds, note }: Omit<CartItem, 'key'>) =>
  JSON.stringify([productId, [...optionIds].sort((a, b) => a - b), note]);

export function addCartItem(items: CartItem[], item: Omit<CartItem, 'key'>): CartItem[] {
  const key = buildKey(item);
  const existing = items.find((current) => current.key === key);
  if (!existing) return [...items, { ...item, key }];
  return updateCartItem(items, key, Math.min(existing.quantity + item.quantity, MAX_QUANTITY));
}

export function updateCartItem(items: CartItem[], key: string, quantity: number): CartItem[] {
  if (quantity <= 0) return items.filter((item) => item.key !== key);
  return items.map((item) => (item.key === key ? { ...item, quantity } : item));
}

export function updateCartNote(items: CartItem[], key: string, note: string | null): CartItem[] {
  const target = items.find((item) => item.key === key);
  if (!target || target.note === note) return items;
  const next = { ...target, note, key: buildKey({ ...target, note }) };
  const twin = items.find((item) => item.key === next.key);
  if (!twin) return items.map((item) => (item.key === key ? next : item));
  const quantity = Math.min(twin.quantity + target.quantity, MAX_QUANTITY);
  return updateCartItem(updateCartItem(items, key, 0), twin.key, quantity);
}

function findProblem(item: CartItem, product: MenuItem | undefined) {
  if (!product) return 'Món không còn bán';
  if (!product.isAvailable) return 'Món đang tạm hết';
  const isValid = product.optionGroups.every(({ options, minSelect, maxSelect }) => {
    const count = options.filter(({ id }) => item.optionIds.includes(id)).length;
    return count >= minSelect && count <= maxSelect;
  });
  const optionCount = product.optionGroups
    .flatMap(({ options }) => options)
    .filter(({ id }) => item.optionIds.includes(id)).length;
  const soldOut = product.optionGroups
    .flatMap(({ options }) => options)
    .find(({ id, isAvailable }) => item.optionIds.includes(id) && !isAvailable);
  if (soldOut) return `${soldOut.name} đang hết, hãy chọn lại món`;
  return isValid && optionCount === item.optionIds.length ? null : 'Lựa chọn đã thay đổi, hãy chọn lại món';
}

export function resolveCart(items: CartItem[], menu: MenuCategory[]) {
  const products = new Map(menu.flatMap((category) => category.products).map((product) => [product.id, product]));
  const lines = items.map((item): CartLine => {
    const product = products.get(item.productId);
    const options =
      product?.optionGroups.flatMap((group) => group.options).filter(({ id }) => item.optionIds.includes(id)) ?? [];
    return {
      ...item,
      productName: product?.name ?? item.productName,
      imageUrl: product?.imageUrl ?? null,
      optionNames: options.map(({ name }) => name),
      lineTotal: calculateLineTotal(
        product?.price ?? 0,
        options.map(({ extraPrice }) => extraPrice),
        item.quantity,
      ),
      problem: findProblem(item, product),
    };
  });
  return {
    lines,
    itemCount: lines.reduce((sum, { quantity }) => sum + quantity, 0),
    subtotal: lines.reduce((sum, { lineTotal }) => sum + lineTotal, 0),
    hasProblem: lines.some(({ problem }) => problem !== null),
  };
}

export const countByProduct = (items: Pick<CartItem, 'productId' | 'quantity'>[]) =>
  items.reduce<Record<number, number>>((counts, { productId, quantity }) => {
    counts[productId] = (counts[productId] ?? 0) + quantity;
    return counts;
  }, {});

export type ResolvedCart = ReturnType<typeof resolveCart>;

export const toOrderItems = (lines: CartLine[]) =>
  lines.map(({ productId, optionIds, quantity, note }) => ({ productId, optionIds, quantity, note }));

export function toReorderItems(items: OrderItem[], menu: MenuCategory[]): Omit<CartItem, 'key'>[] {
  const products = new Map(menu.flatMap((category) => category.products).map((product) => [product.id, product]));
  return items.flatMap((item) => {
    const { productId, productName, quantity, note, options } = item;
    const available = products.get(productId)?.optionGroups ?? [];
    const optionIds = options.flatMap(({ groupName, optionName }) =>
      available
        .filter(({ name }) => name === groupName)
        .flatMap((group) => group.options)
        .filter(({ name }) => name === optionName)
        .map(({ id }) => id),
    );
    const next = { productId, productName, quantity, note, optionIds };
    const isSame = optionIds.length === options.length;
    return isSame && !findProblem({ ...next, key: '' }, products.get(productId)) ? [next] : [];
  });
}
