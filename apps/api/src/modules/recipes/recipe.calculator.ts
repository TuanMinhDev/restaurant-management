import { getDefaultOptions, roundQuantity } from '@restaurant/shared';

interface RecipeQuantity {
  itemId: number;
  optionName: string | null;
  quantity: unknown;
  wastePercent: unknown;
}

export const getGrossQuantity = (quantity: number, wastePercent: number) => quantity / (1 - wastePercent / 100);

export function calculateNeeds(items: RecipeQuantity[], optionNames: string[], portions: number) {
  const needs = new Map<number, number>();
  for (const { itemId, optionName, quantity, wastePercent } of items) {
    const times = optionName ? optionNames.filter((name) => name === optionName).length : 1;
    if (times === 0) continue;
    const gross = getGrossQuantity(Number(quantity), Number(wastePercent)) * times * portions;
    needs.set(itemId, roundQuantity((needs.get(itemId) ?? 0) + gross));
  }
  return needs;
}

export const getDefaultOptionNames = (
  groups: { minSelect: number; options: { name: string; isAvailable?: boolean }[] }[],
) => groups.flatMap((group) => getDefaultOptions(group).map(({ name }) => name));
