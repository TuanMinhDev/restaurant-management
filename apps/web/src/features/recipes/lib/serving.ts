import {
  type ProductOption,
  type RecipeDetail,
  type RecipeLine,
  type RecipeSupply,
  calculateLineTotal,
  calculateNeeds,
  countPortions,
  getDefaultOptions,
} from '@restaurant/shared';

export interface ServingLine {
  id: number;
  item: RecipeLine['item'];
  perServing: number;
  wastePercent: number;
  total: number;
  cost: number | null;
  supply: RecipeSupply | undefined;
  servingsLeft: number | null;
}

export type OptionSelection = Record<number, number[]>;

export const getDefaultSelection = ({ optionGroups }: RecipeDetail): OptionSelection =>
  Object.fromEntries(optionGroups.map((group) => [group.id, getDefaultOptions(group).map(({ id }) => id)]));

export const getSelectedOptions = ({ optionGroups }: RecipeDetail, selection: OptionSelection): ProductOption[] =>
  optionGroups.flatMap(({ id, options }) => options.filter((option) => selection[id]?.includes(option.id)));

export const roundForDisplay = (quantity: number) =>
  Math.abs(quantity) >= 100 ? Math.round(quantity) : Math.round(quantity * 10) / 10;

export const getServingUnit = (lines: { item: { name: string } }[]) =>
  lines.some(({ item }) => item.name.startsWith('Ly ')) ? 'cốc' : 'phần';

export function calculateServing(
  recipe: RecipeDetail,
  options: ProductOption[],
  servings: number,
  supplies: RecipeSupply[],
) {
  const lines = recipe.versions.find(({ isCurrent }) => isCurrent)?.items ?? [];
  const optionNames = options.map(({ name }) => name);
  const rows = lines.map((line) => ({ ...line, itemId: line.item.id }));
  const perServing = calculateNeeds(rows, optionNames, 1);
  const total = calculateNeeds(rows, optionNames, servings);
  const servingLines = [...total].map(([id, needed]): ServingLine => {
    const supply = supplies.find(({ item }) => item.id === id);
    const line = lines.find(({ item }) => item.id === id)!;
    const single = perServing.get(id) ?? 0;
    return {
      id,
      item: line.item,
      wastePercent: line.wastePercent,
      perServing: single,
      total: needed,
      cost: supply ? Math.round(needed * supply.unitCost) : null,
      supply,
      servingsLeft: supply ? countPortions(supply.quantity, single) : null,
    };
  });
  const cost = servingLines.reduce((sum, line) => sum + (line.cost ?? 0), 0);
  const revenue = calculateLineTotal(
    recipe.price,
    options.map(({ extraPrice }) => extraPrice),
    servings,
  );
  const limiting = servingLines
    .filter(({ servingsLeft }) => servingsLeft !== null)
    .sort((a, b) => a.servingsLeft! - b.servingsLeft!)[0];
  return { lines: servingLines, cost, revenue, limiting };
}
